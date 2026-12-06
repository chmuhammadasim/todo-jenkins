# Dockerized Todo App — Student Jenkins Lab

A small full-stack todo application that you build and deploy with **Jenkins**.
No cloud account or container registry is needed: Jenkins builds the images on
its Docker host and starts the stack with Docker Compose.

This guide assumes a Linux lab machine or VM where you can install Docker and
give the Jenkins service access to it.

```text
                    Jenkins build + deploy
                             │
                             ▼
 Browser ──▶ frontend (nginx, :80) ──/api/*──▶ backend (Express, :3000) ──▶ db (PostgreSQL, :5432)
   :8088       React build                    REST API                    named volume
```

| Part | Technology |
| --- | --- |
| Frontend | React 18 + Vite, served by nginx |
| Backend | Node.js 22 + Express |
| Database | PostgreSQL 16 |
| Containers | Docker + Docker Compose |
| CI/CD | Jenkins Declarative Pipeline |

Only the frontend is published on the host (`8088` by default). The API and
database are reachable only inside the Compose network.

How the containers fit together:

- **frontend** is a multi-stage build: Node builds the React app, then nginx
  serves the static files and proxies `/api/*` to the backend.
- **backend** is a small Node.js image that runs as a non-root user. It creates
  the `todos` table on startup if it does not exist.
- **db** uses the official PostgreSQL image. `db/init.sql` adds demo rows only
  when the database volume is first created.

## What you will practice

- Building frontend and backend images with Docker
- Running a multi-container app with Docker Compose
- Writing and running a Jenkins pipeline
- Verifying a deployment automatically
- Debugging containers, ports, and Jenkins permissions

## Project layout

```text
todo-app/
├── backend/                  # Express API (Node 22)
│   ├── server.js
│   ├── package.json
│   └── Dockerfile
├── frontend/                 # React app + nginx
│   ├── src/
│   ├── nginx.conf            # serves the build and proxies /api
│   ├── package.json
│   └── Dockerfile
├── db/init.sql               # initial schema + demo rows
├── scripts/smoke-test.sh     # end-to-end check used by Jenkins
├── docker-compose.yml        # builds and runs the whole stack
├── .env.example              # local settings (copy to .env)
├── Jenkinsfile               # the pipeline
└── README.md
```

## Part 1 — Run the app locally (optional, 2 minutes)

You do not need this step if you only want the Jenkins deployment, but it is a
good way to check that the app works before involving Jenkins.

Requirements: Docker Engine and Docker Compose v2.20+.

```bash
cp .env.example .env
docker compose up --build -d --wait
```

Open <http://localhost:8088>. You should see the todo list with two demo items.

Useful commands:

```bash
docker compose ps
docker compose logs -f backend
docker compose down       # stop, keep the database volume
docker compose down -v    # stop and delete the database data
```

> The app uses port `8088` because Jenkins commonly uses port `8080`.
> You can change `APP_PORT` in `.env` if you need another port.

## Part 2 — Prepare Jenkins

### 2.1 Prerequisites

On the machine where Jenkins will run:

- [ ] Docker Engine installed and running
- [ ] Docker Compose v2.20 or newer (`docker compose version`)
- [ ] Jenkins LTS installed and reachable in a browser
- [ ] `git`, `curl`, and `bash` installed
- [ ] Port `8088` free (or a different `APP_PORT` chosen)

The pipeline runs **on the Jenkins machine**. It builds the images there and
starts the containers there. Nothing is pushed to Docker Hub.

### 2.2 Check Docker and Compose

```bash
docker --version
docker compose version
```

If these commands fail, install Docker first. On a disposable lab VM, the
convenience script is the quickest option:

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"
```

Log out and back in so the group change applies.

> For a real machine, use the official instructions:
> <https://docs.docker.com/engine/install/>

### 2.3 Install Jenkins (skip if already provided)

Install Jenkins LTS for your operating system:

<https://www.jenkins.io/doc/book/installing/>

On Debian/Ubuntu, the unlock password after installation is:

```bash
sudo cat /var/lib/jenkins/secrets/initialAdminPassword
```

Open <http://localhost:8080>, enter the password, and install the **suggested
plugins**. The suggested set includes Git and Pipeline, which are all this lab
needs. You do **not** need the Docker Pipeline plugin — the pipeline calls the
Docker CLI directly.

### 2.4 Give Jenkins permission to use Docker

This is the most common setup problem. Jenkins runs as the `jenkins` OS user,
which is usually not allowed to use the Docker daemon yet.

```bash
sudo usermod -aG docker jenkins
sudo systemctl restart jenkins
```

Verify that the **jenkins** user itself can use Docker:

```bash
sudo -u jenkins docker run --rm hello-world
```

If you see `Hello from Docker!`, Jenkins is ready. If you see
`permission denied while trying to connect to the Docker daemon socket`, repeat
the group command, restart Jenkins, and check again.

> Security note: membership in the `docker` group is effectively root-level
> access to the host. Use a dedicated lab machine or VM.

### 2.5 Put the code in a Git repository

Jenkins needs a repository URL. Your instructor may already provide one. If you
are creating your own:

```bash
cd todo-app
git init -b main
git add .
git commit -m "Dockerized todo app with Jenkins pipeline"
git remote add origin <YOUR_REPOSITORY_URL>
git push -u origin main
```

A public repository is easiest for a lab. For a private repository, add
credentials in Jenkins under **Manage Jenkins → Credentials** and select them
when creating the job.

> `.env` is intentionally ignored by Git. Jenkins does not need it; Docker
> Compose defaults are used.

### 2.6 Create the Jenkins pipeline job

1. Open Jenkins and choose **New Item**.
2. Enter the name `todo-app`, select **Pipeline**, and click **OK**.
3. Under **Pipeline**:
   - Definition: **Pipeline script from SCM**
   - SCM: **Git**
   - Repository URL: your repository URL
   - Branch Specifier: `*/main`
   - Script Path: `Jenkinsfile`
4. Click **Save**.
5. Click **Build Now**.

No credentials or parameters are required. The job reads everything from the
`Jenkinsfile`.

### 2.7 Open the deployed app

When the build is green, open:

```text
http://localhost:8088
```

If Jenkins is on another machine, use:

```text
http://<jenkins-server-ip>:8088
```

Make sure TCP port `8088` is allowed through the server firewall. On a lab VM
with UFW:

```bash
sudo ufw allow 8088/tcp
```

The first build can take a few minutes because Docker downloads the Node,
nginx, and PostgreSQL base images. Later builds are much faster.

## What the pipeline does

| Stage | Command / action |
| --- | --- |
| **Checkout** | Clones your Git repository |
| **Check tools** | Verifies Docker, Compose, curl, bash, and Docker daemon access |
| **Build images** | `docker compose build --pull` builds the backend and frontend images, tagged with the Jenkins build number |
| **Deploy stack** | `docker compose up -d --remove-orphans --wait` recreates containers and waits for healthchecks |
| **Verify deployment** | Runs `scripts/smoke-test.sh`: checks the frontend, API health, and create/toggle/delete operations |

On failure, the job prints `docker compose ps` and the last 100 log lines.

Notes:

- Images are tagged with the build number (`todo-app/backend:12`, etc.), so you
  can see exactly which build is running with `docker compose ps`.
- The database is a named volume (`todo-app_db-data`). Redeploying the app does
  not delete your todos.
- Jenkins **does not** stop the app when the build finishes. The containers keep
  running until you stop them.

## Deploying changes

After changing the code:

```bash
git add .
git commit -m "Update the todo app"
git push
```

Then click **Build Now** in Jenkins. The pipeline rebuilds the images and
recreates the frontend/backend containers. The database volume is preserved.

### Optional: deploy automatically on every push

1. In the job: **Configure → Build Triggers → GitHub hook trigger for GITScm
   polling**.
2. In GitHub: **Settings → Webhooks → Add webhook**
   - Payload URL: `http://<jenkins-server>:8080/github-webhook/`
   - Content type: `application/json`
   - Event: **Just the push event**
3. Push a commit and watch Jenkins start the build.

## Managing the running deployment

### If Jenkins runs on your machine

Run these from your local copy of the repository:

```bash
cd todo-app
docker compose ps
docker compose logs -f backend
docker compose logs -f frontend
docker compose logs -f db
```

### If Jenkins is on a remote server

SSH into the Jenkins machine and use the Jenkins workspace:

```bash
cd /var/lib/jenkins/workspace/todo-app

docker compose ps
docker compose logs -f backend
docker compose down          # stop the app, keep the database
docker compose down -v       # stop the app and delete the database
```

If your Jenkins job has a different name, use
`/var/lib/jenkins/workspace/<job-name>`. If your user cannot read the Jenkins
home directory, prefix the commands with `sudo -u jenkins`.

> Stopping or failing the Jenkins **job** does not stop the containers. Use
> `docker compose down` when you want the app to stop.

### View the database

```bash
docker compose exec db psql -U todo -d todo
```

Useful SQL:

```sql
SELECT * FROM todos;
DELETE FROM todos WHERE completed = true;
\q
```

## Configuration

| Setting | Local Docker Compose | Jenkins |
| --- | --- | --- |
| App port | `APP_PORT` in `.env` | `APP_PORT` in the `environment` block of `Jenkinsfile` |
| Database | `POSTGRES_*` in `.env` | Defaults in `docker-compose.yml` |
| Image tag | `latest` by default | `BUILD_NUMBER` automatically |

If you change `APP_PORT` in the `Jenkinsfile`, commit and push the change, then
run the job again. Jenkins overrides the value from `.env`.

The lab database password is `todo_secret`. Change it in `docker-compose.yml`
for anything beyond a classroom exercise, and remember that an existing
database volume keeps the password it was created with.

## Troubleshooting

### Jenkins: `permission denied while trying to connect to the Docker daemon socket`

The Jenkins OS user is not in the `docker` group.

```bash
sudo usermod -aG docker jenkins
sudo systemctl restart jenkins
sudo -u jenkins docker run --rm hello-world
```

### Jenkins: `docker: command not found` or `docker compose: command not found`

Docker is missing from the Jenkins user's `PATH`, or Compose v2 is not
installed. Check from the same account Jenkins uses:

```bash
sudo -u jenkins bash -lc 'docker --version && docker compose version'
```

Install Docker Engine and the Compose plugin if either command fails.

### `Bind for 0.0.0.0:8088 failed: port is already allocated`

Something else is using port 8088. Find it:

```bash
sudo ss -ltnp | grep 8088
docker ps
```

Stop the other container/process, or change `APP_PORT` in the `Jenkinsfile`
(and in `.env` for local runs) to a free port.

### The pipeline fails at “Verify deployment”

Inspect the running containers and logs:

```bash
docker compose ps
docker compose logs --tail=100 backend
docker compose logs --tail=100 frontend
docker compose logs --tail=100 db
```

Common causes are an unhealthy backend, a database that is still starting, or
the app not being reachable on `localhost:<port>` from Jenkins.

### The frontend loads but the API returns `502 Bad Gateway`

nginx cannot reach the backend. Check:

```bash
docker compose ps
docker compose logs backend
```

The backend healthcheck must be `healthy`. If the database password was changed
after the volume was created, reset the lab database with
`docker compose down -v` and deploy again (this deletes todos).

### Changes do not appear after pushing

- Confirm the Jenkins build finished successfully.
- Confirm you pushed to the same branch Jenkins is building (`main`).
- Hard-refresh the browser (`Ctrl+Shift+R`).
- Check which image is running with `docker compose ps`.

### Jenkins cannot clone the repository

- Check the repository URL and branch (`*/main`).
- A private repository needs credentials configured in Jenkins.
- The Jenkins machine must have network access to GitHub/GitLab.

### Jenkins itself runs inside Docker

The pipeline expects Docker CLI, Docker Compose, and access to the Docker
daemon. If Jenkins is containerized, mount `/var/run/docker.sock` into the
container and install the Docker CLI and Compose plugin inside it. Also note
that `localhost:8088` inside the Jenkins container is not the Docker host;
run Jenkins with host networking or adjust the verification URL accordingly.
For this lab, a native Jenkins installation is simpler.

## API reference

| Method | Path | Body | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | – | Health check (also checks the database) |
| `GET` | `/api/todos` | – | List todos |
| `POST` | `/api/todos` | `{"title":"Buy milk"}` | Create a todo |
| `PATCH` | `/api/todos/:id` | `{"completed":true}` | Mark done/undone |
| `DELETE` | `/api/todos/:id` | – | Delete a todo |

Titles are required, trimmed, and limited to 255 characters.

## Student exercises

1. **Change the UI**: update the heading, colors, or add a dark/light theme.
2. **Edit a todo**: add `PATCH /api/todos/:id` support for `title` and an edit
   button in the UI.
3. **Add priority**: add a database column, API field, and UI badge.
4. **Add a test stage**: create a small backend test and run it in the pipeline
   before the deploy stage.
5. **Add filters**: show All / Active / Completed using client-side filtering.
6. **Automate deploys**: configure the GitHub webhook.
7. **Advanced**: push the images to Docker Hub and deploy them on a second VM.

## Security notes for the lab

This project is intentionally simple and is **not production-ready**:

- HTTP only, no authentication, no rate limiting
- A default database password in the Compose file
- The database is not exposed outside Docker, but the app has no user accounts

Use it on a local machine or an isolated lab network. Do not expose it directly
to the public internet. In a real deployment, add HTTPS, secret management,
authentication, backups, and database migrations.

## Clean up

To stop the app and remove the lab database:

```bash
cd /var/lib/jenkins/workspace/todo-app
docker compose down -v
```

To clean up dangling image layers:

```bash
docker image prune -f
```

Old build-tagged images remain available for rollback. List them with
`docker image ls 'todo-app/*'` and remove old tags with `docker rmi` if disk
space is limited.

## Quick reference

```bash
# Build and start locally
cp .env.example .env
docker compose up --build -d --wait

# Run the same check Jenkins runs
bash scripts/smoke-test.sh http://localhost:8088

# Status and logs
docker compose ps
docker compose logs -f backend

# Stop / reset
docker compose down
docker compose down -v
```

Jenkins job: **New Item → Pipeline → Pipeline script from SCM → `Jenkinsfile`**.

# Deploy the Todo App with Docker and Jenkins

In this lab you will do three things:

1. Run the app with **Docker only**.
2. Stop it.
3. Put the code in **Git** and deploy it with **Jenkins**.

You do **not** need to write code.

## Addresses

| What | Address |
| --- | --- |
| Todo app (Docker only) | `http://localhost:8088` |
| Jenkins | `http://localhost:8080` |
| Todo app (deployed by Jenkins) | `http://localhost:8088` |

> If Jenkins is on another computer, replace `localhost` with that computer's
> IP address or hostname. Ask your instructor if you are not sure.

## Contents

1. [Before you start](#before-you-start)
2. [Part 1 — Run with Docker only](#part-1--run-with-docker-only)
3. [Part 2 — Put the code in Git](#part-2--put-the-code-in-git)
4. [Part 3 — Deploy with Jenkins](#part-3--deploy-with-jenkins)
5. [Success checklist](#success-checklist)
6. [Troubleshooting](#troubleshooting)

---

## Before you start

Your instructor will give you:

1. The **Jenkins address** and your **login**.
2. A **Git repository link** for the todo app, or a copy of the code folder.

Write them here before you start:

```text
Jenkins address:  ______________________________________
Jenkins username: ______________________________________
Jenkins password: ______________________________________
Repository link:  ______________________________________
```

You also need:

- [ ] A web browser
- [ ] A terminal
- [ ] Docker installed
- [ ] Permission to create a job in Jenkins
- [ ] About 20–30 minutes

> This guide uses Linux commands such as `cd`, `cp`, and `sudo`. If you are on
> Windows, use WSL or Git Bash, or ask your instructor.

### How to use this guide

- Grey boxes are commands or values to copy.
- **Copy the whole box**, paste it into the terminal, and press **Enter**.
- Parts written inside `< >` must be replaced with your own information.
  For example, replace `<YOUR_GITHUB_URL>` with your real GitHub URL.
- The guide assumes the project folder is at `~/todo-app`. If your folder is
  somewhere else, use your own path instead.
- Do the steps **in order**.
- If a command fails, read the **first error** and go to **Troubleshooting**.

---

# Part 1 — Run with Docker only

In this part, Jenkins is not involved. We use Docker directly so you can see how
the app works.

## 1.1 Open the project folder

Open a terminal.

If your instructor gave you the code folder, run:

```bash
cd ~/todo-app
```

If your folder is somewhere else, use that path instead of `~/todo-app`.

If you need to download the code from the Git repository, run these two commands
and replace the URL with the link from your instructor:

```bash
git clone <INSTRUCTOR_REPOSITORY_URL>
```

```bash
cd todo-app
```

Check that you are in the correct folder:

```bash
pwd
```

```bash
ls
```

You should see these files and folders:

```text
backend  db  docker-compose.yml  frontend  Jenkinsfile  README.md  scripts
```

If you do not see them, you are in the wrong folder. Run `cd ~/todo-app` and try
again.

---

## 1.2 Check that Docker is installed

Run:

```bash
docker --version
```

You should see something like:

```text
Docker version 29.9.3, build 5457199
```

Now check Docker Compose:

```bash
docker compose version
```

You should see something like:

```text
Docker Compose version v5.7.0
```

If either command says **command not found**, ask your instructor to install
Docker and Docker Compose. Do not continue until both commands work.

> Docker Compose must be version **2.20 or newer** for the `--wait` option used
> below.

---

## 1.3 Create the local settings file

Run:

```bash
cp .env.example .env
```

This creates a file named `.env`. Do not edit it for this lab.

If you see `cp: cannot stat '.env.example'`, you are in the wrong folder. Run
`cd ~/todo-app` and try again.

---

## 1.4 Build and start the app

Run:

```bash
docker compose up --build -d --wait
```

What this command does:

- `--build` builds the frontend and backend images from the Dockerfiles.
- `-d` runs the containers in the background.
- `--wait` waits until all containers are healthy.

The first run can take **3–5 minutes** because Docker must download the base
images. Wait until the command finishes and you see your prompt again.

If you see **`unknown flag: --wait`**, your Docker Compose is too old. Ask your
instructor to update it.

---

## 1.5 Open the app

Open this address in your browser:

```text
http://localhost:8088
```

You should see a dark page with **"Today's list"** and two demo tasks.

Test it:

1. Type a task in the box.
2. Click **Add**.
3. Refresh the page (`F5`).
4. Your task should still be there.

If your task disappears after refreshing, go to **Troubleshooting**.

---

## 1.6 Look at the running containers

Run:

```bash
docker compose ps
```

You should see three containers:

```text
todo-app-backend-1   ... healthy
todo-app-db-1        ... healthy
todo-app-frontend-1  ... healthy   0.0.0.0:8088->80/tcp
```

The frontend is the only container exposed to your browser. The backend and
database are private inside Docker.

---

## 1.7 Stop the app

Run:

```bash
docker compose down
```

This stops and removes the three containers, but **keeps the database volume**.
Your todos are not deleted.

If you want to delete the database too, run this instead:

```bash
docker compose down -v
```

For this lab, **you do not need `-v`**. Keeping the data is useful: after Jenkins
deploys the app, you can check whether your todo is still there.

---

## 1.8 Check that the app stopped

Run:

```bash
docker ps --filter name=todo-app
```

You should see **no todo-app containers**.

You may still see the `jenkins` container. That is fine — Jenkins should keep
running.

---

# Part 2 — Put the code in Git

Jenkins needs a **Git repository URL**. This part shows you how to get one.

## 2.0 Do you already have a repository link?

Your instructor may already have created a repository for you.

- **If you have a link from your instructor:** use that link in Part 3. You can
  skip the GitHub creation steps below.
- **If you want your own GitHub repository:** follow steps 2.1–2.7.

To check that your code folder is a Git repository, run:

```bash
cd ~/todo-app
git log --oneline
```

If you see a line with a commit message, Git is ready. If you see
`fatal: not a git repository`, follow 2.1–2.7.

---

## 2.1 Check that Git is installed

Run:

```bash
git --version
```

You should see something like:

```text
git version 2.47.3
```

If Git is not installed, ask your instructor.

---

## 2.2 Tell Git your name and email

This is needed only the first time you use Git on this computer.

Run these two commands and replace the name and email with your own:

```bash
git config --global user.name "Your Name"
```

```bash
git config --global user.email "you@example.com"
```

Check your settings:

```bash
git config --global user.name
```

```bash
git config --global user.email
```

---

## 2.3 Create an empty GitHub repository

1. Open <https://github.com> in your browser.
2. Sign in, or create a free account.
3. Click the **+** button in the top-right corner.
4. Click **New repository**.
5. In **Repository name**, type:
   `todo-app`
6. Choose **Public**.
7. **Do not** tick **Add a README file**.
8. **Do not** choose a `.gitignore` or a license.
9. Click **Create repository**.
10. On the next page, copy the **HTTPS** URL. It looks like:

```text
https://github.com/YOUR-USERNAME/todo-app.git
```

Keep this page open. You will need this URL in steps 2.6 and Part 3.

> Use the **HTTPS** URL, not the SSH URL. The SSH URL starts with `git@github.com:`.

---

## 2.4 Go to the project folder

Run:

```bash
cd ~/todo-app
```

Check:

```bash
pwd
```

The output should end with:

```text
/todo-app
```

---

## 2.5 Create the first commit

Run:

```bash
git init -b main
```

```bash
git add .
```

```bash
git commit -m "Initial commit"
```

If Git says **"nothing to commit"**, that is okay. It means the folder already
had a commit.

Check that the commit exists:

```bash
git log --oneline
```

You should see a line with `Initial commit` or `Dockerized todo app...`.

> `.env` is ignored by Git and will not be uploaded. That is correct. It contains
> local settings and should not be committed.

---

## 2.6 Connect your GitHub repository

Run this command to remove an old GitHub connection, if one exists:

```bash
git remote remove origin 2>/dev/null || true
```

Now add your GitHub repository. Replace the part inside `< >` with the HTTPS URL
you copied in step 2.3:

```bash
git remote add origin <YOUR_GITHUB_URL>
```

For example, if your URL is `https://github.com/student1/todo-app.git`, the
command would be:

```bash
git remote add origin https://github.com/student1/todo-app.git
```

Check that it worked:

```bash
git remote -v
```

You should see your GitHub URL twice, with `(fetch)` and `(push)`.

---

## 2.7 Push the code to GitHub

Run:

```bash
git branch -M main
```

```bash
git push -u origin main
```

### If GitHub asks for a username and password

GitHub does **not** accept your normal account password in the terminal. You need
a **personal access token**. This is a one-time setup:

1. Go to GitHub in your browser.
2. Click your profile picture → **Settings**.
3. Scroll down and click **Developer settings**.
4. Click **Personal access tokens** → **Tokens (classic)**.
5. Click **Generate new token (classic)**.
6. In **Note**, type: `todo-app`
7. Set **Expiration** to 7 days.
8. Tick the **repo** checkbox.
9. Click **Generate token**.
10. Copy the token. It is shown only once.

When the terminal asks for your password:

- **Username:** your GitHub username.
- **Password:** paste the token.

The terminal will not show the token while you paste it. That is normal. Press
**Enter**.

### Check that the push worked

Run:

```bash
git log --oneline
```

Now refresh your GitHub page. You should see the project files:
`backend`, `frontend`, `db`, `Jenkinsfile`, `README.md`, and so on.

You should **not** see `.env`. That is correct.

If the push failed, go to **Troubleshooting**.

---

# Part 3 — Deploy with Jenkins

Now Jenkins will do the same deployment you did in Part 1, but automatically.

> Before you start, make sure you finished **Step 1.7** and stopped the
> Docker-only app. Both deployments use port `8088`, so the port must be free.

## 3.1 Log in to Jenkins

1. Open your Jenkins address in the browser.
   For example: `http://localhost:8080`
2. Log in with the username and password from your instructor.
3. Stop when you see the Jenkins dashboard.

---

## 3.2 Check that Jenkins can use Docker

**Skip this step if your instructor says Jenkins is already configured.**

This step is for your own lab VM where you can use `sudo`.

Run these commands one at a time:

```bash
sudo usermod -aG docker jenkins
```

```bash
sudo systemctl restart jenkins
```

Jenkins will restart. Wait about 30 seconds. If Jenkins asks you to log in again,
log in with the same username and password.

```bash
sudo -u jenkins docker run --rm hello-world
```

You should see:

```text
Hello from Docker!
```

If you see **permission denied**, run the three commands again and wait 30
seconds. If Jenkins is running inside Docker, or you do not have `sudo`, ask your
instructor.

---

## 3.3 Create the pipeline job

Do this in the Jenkins web page.

1. Click **New Item**.
2. In **Enter an item name**, copy and paste:
   `todo-app`
3. Click **Pipeline**.
4. Click **OK**.
5. Find the **Pipeline** section.
6. Change **Definition** to:
   `Pipeline script from SCM`
7. Change **SCM** to:
   `Git`
8. In **Repository URL**, paste the GitHub link from step 2.3, or the link your
   instructor gave you.
9. In **Branch Specifier**, copy and paste:
   `*/main`
10. In **Script Path**, copy and paste:
    `Jenkinsfile`
11. Click **Save**.
12. Click **Build Now** on the left side.

A new build appears under **Build History**, for example `#1`.

> If the name `todo-app` is already taken, use `todo-app-yourname`.
> Use that same job name wherever this guide mentions `todo-app`.

---

## 3.4 Wait for the build to finish

1. Click the build number under **Build History**.
2. Click **Console Output** on the left.
3. Scroll to the bottom.
4. Wait for:

```text
Finished: SUCCESS
```

The first build can take **5–10 minutes** because Docker must download images.
Later builds are much faster.

If the build says **`Finished: FAILURE`**, go to **Troubleshooting**.

---

## 3.5 Open the Jenkins-deployed app

Open:

```text
http://localhost:8088
```

If Jenkins is on another computer:

```text
http://<JENKINS-SERVER-IP>:8088
```

You should see the todo app again.

If you kept the database volume from Part 1 and Jenkins is on the same machine,
the todo you added earlier should still be there. This shows that the database
survived the Docker-only stop and the Jenkins deployment.

If you ran `docker compose down -v`, the database was deleted, so you will see
only the two demo tasks. That is also correct.

Add another todo and refresh the page to confirm everything works.

---

# Success checklist

You are finished when all of these are true:

- [ ] The app ran with Docker only at `http://localhost:8088`.
- [ ] You stopped it with `docker compose down`.
- [ ] `docker ps --filter name=todo-app` showed no todo-app containers.
- [ ] Your code is visible in your GitHub repository.
- [ ] The Jenkins build says `Finished: SUCCESS`.
- [ ] The app opens after the Jenkins deployment.
- [ ] You can add a todo, and it survives a page refresh.

Take screenshots of:

1. The Docker-only todo app.
2. The GitHub repository page.
3. The green Jenkins build.
4. The Jenkins-deployed todo app.

---

# What Jenkins is doing

When you click **Build Now**, Jenkins:

1. Downloads the code from your Git repository.
2. Builds the frontend and backend Docker images.
3. Starts three containers: frontend, backend, and PostgreSQL.
4. Runs a smoke test (health check + create/toggle/delete a todo).
5. Leaves the app running.

The instructions are in the `Jenkinsfile`. You do not need to edit it for this
lab.

---

# Build again

To deploy again:

1. Go to Jenkins.
2. Open the `todo-app` job.
3. Click **Build Now**.
4. Wait for `Finished: SUCCESS`.
5. Refresh `http://localhost:8088`.

Your todos are not deleted when you rebuild. The database is stored in a Docker
volume.

If you changed the code, push it to GitHub first:

```bash
cd ~/todo-app
```

```bash
git add .
```

```bash
git commit -m "Update the todo app"
```

```bash
git push
```

Then click **Build Now** in Jenkins.

> If you are using your instructor's repository, you may not have permission to
> push changes to it. Use your own copy/fork, or ask your instructor.

---

# Useful commands

Run these from the project folder:

```bash
cd ~/todo-app
```

## Docker-only stack

```bash
docker compose ps
```

```bash
docker compose logs -f backend
```

Press `Ctrl+C` to stop watching logs.

```bash
docker compose down
```

This stops the app but keeps the database.

```bash
docker compose down -v
```

This stops the app and deletes the database. Use with care.

## Check the app

```bash
docker ps --filter name=todo-app
```

```bash
curl http://localhost:8088/api/health
```

Expected output:

```text
{"status":"ok"}
```

## Git

```bash
git status
```

```bash
git log --oneline
```

```bash
git remote -v
```

---

# Troubleshooting

Always start with the **first red error** in the Jenkins Console Output. Copy it
and search for it below.

## Docker: `command not found`

Docker is not installed on this machine. Ask your instructor. Do not try to
install Docker on a shared Jenkins machine.

## Docker: `unknown flag: --wait`

Your Docker Compose is too old. Ask your instructor to install Docker Compose
v2.20 or newer.

## Docker: `Cannot connect to the Docker daemon`

Docker is installed but not running.

```bash
sudo systemctl start docker
```

Then try again. If it still fails, ask your instructor.

## `cp: cannot stat '.env.example'`

You are in the wrong folder. Run:

```bash
cd ~/todo-app
ls
```

You should see `docker-compose.yml` and `.env.example` in the list.

## Port 8088 is already in use

Another copy of the todo app is running.

Check:

```bash
docker ps --filter name=todo-app
```

If you see todo-app containers, stop them:

```bash
docker stop todo-app-frontend-1 todo-app-backend-1 todo-app-db-1
```

Then try again.

If you still get the error, another program is using port 8088. Ask your
instructor.

## The app shows `502 Bad Gateway`

Wait 30 seconds and refresh. The backend may still be starting.

If it stays broken, run:

```bash
docker ps --filter name=todo-app
```

```bash
docker logs --tail=50 todo-app-backend-1
```

Show the output to your instructor.

## The app page does not open

Check these:

1. The address uses port **8088**, not 8080.
2. Jenkins and the app are on the same machine.
3. If Jenkins is remote, use the server's IP address, not `localhost`.
4. Your instructor has opened port `8088` on the firewall.

## My todo disappears after refreshing

The database container may not be running. Check:

```bash
docker compose ps
```

All three containers should be **healthy**. If the database is not healthy, run:

```bash
docker logs --tail=50 todo-app-db-1
```

Show the output to your instructor.

## Git: `command not found`

Ask your instructor to install Git.

## Git: `fatal: not a git repository`

You are in the wrong folder. Run:

```bash
cd ~/todo-app
git status
```

## Git: `remote origin already exists`

Replace the old remote with your URL:

```bash
git remote set-url origin <YOUR_GITHUB_URL>
```

Then run:

```bash
git push -u origin main
```

## GitHub asks for a password / `Authentication failed`

Use a personal access token, not your GitHub password. Follow the steps in
**2.7**.

## Git: `Repository not found`

- Check the URL is exactly the one GitHub shows.
- Make sure the repository is **Public**.
- Make sure you are logged in to the correct GitHub account.

## Git: `src refspec main does not match any`

You have not made a commit yet. Run:

```bash
git add .
git commit -m "Initial commit"
git branch -M main
git push -u origin main
```

## Git: `Updates were rejected`

The GitHub repository is not empty. It probably has a README file.

The easiest fix:

1. Delete the GitHub repository.
2. Create a new repository with the same name.
3. Do **not** add a README, `.gitignore`, or license.
4. Run:

```bash
git remote set-url origin <YOUR_NEW_GITHUB_URL>
git push -u origin main
```

## Jenkins: `permission denied` for Docker

Run:

```bash
sudo usermod -aG docker jenkins
```

```bash
sudo systemctl restart jenkins
```

```bash
sudo -u jenkins docker run --rm hello-world
```

Wait for `Hello from Docker!`, then click **Build Now** again.

## Jenkins build fails at **Checkout**

Check:

1. **Repository URL** — copy it again from GitHub or your instructor.
2. **Branch Specifier** — must be exactly `*/main`.
3. **Private repository** — you need credentials from your instructor.

## Jenkins: `Jenkinsfile not found`

1. Open the job and click **Configure**.
2. Find **Script Path**.
3. It must be exactly:

```text
Jenkinsfile
```

Capital `J`, no spaces, no `.txt`.

## I do not see the `todo-app` job

- Are you logged in to the correct Jenkins address?
- Did you complete Step 3.3?
- Refresh the browser.
- If you used another job name, look for that name.

## The Jenkins build is still running after 20 minutes

The first build may be downloading large images. Wait a little longer.

If it is still running after 30 minutes, open **Console Output**, copy the last 30
lines, and show them to your instructor.

---

# For the instructor

Before giving this README to students, check:

- [ ] Docker Engine and Docker Compose v2.20+ are installed on each Jenkins VM.
- [ ] Jenkins has the **Git** and **Pipeline** plugins.
- [ ] The `jenkins` OS user can run `docker`.
- [ ] Port `8088` is open on the firewall.
- [ ] This project is in a Git repository students can read.
- [ ] You have given students the repository URL.
- [ ] Jenkins and the app are on the same machine, or students know the server
      IP address.

The pipeline builds and runs everything **on the Jenkins machine**. It does not
need a container registry, SSH, or a cloud account.

The easiest classroom setup is to create **one public Git repository** with this
code and give every student the same URL. Then students do not need GitHub
accounts or tokens for Part 2.

If several students share one Jenkins, give each student a different `APP_PORT`
in their copy of the `Jenkinsfile`, and a different job name.

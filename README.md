# Deploy the Todo App with Jenkins

This is a step-by-step lab. You do **not** need to write code.

By the end you will have:

| What | Address |
| --- | --- |
| Jenkins | `http://localhost:8080` |
| Todo app | `http://localhost:8088` |

> If Jenkins is on another computer, replace `localhost` with the address your
> instructor gives you.

## Before you start

Your instructor will give you two things:

1. The **Jenkins address** and your **login**.
2. The **Git repository link** for the todo app.

Write them here before you continue:

```text
Jenkins address:  ______________________________________
Repository link:  ______________________________________
Login:            ______________________________________
```

You also need:

- [ ] A web browser
- [ ] Access to a terminal on the Jenkins machine (only needed for troubleshooting)
- [ ] About 15 minutes

## How to use this guide

- Grey boxes are commands **or values to copy**.
- Copy the **whole box**, paste it, and press **Enter**.
- Do not type the `$` sign. It is not shown in the boxes.
- Do the steps **in order**.
- If something fails, go to **Troubleshooting** at the bottom.

---

## Step 1 — Log in to Jenkins

1. Open your browser.
2. Go to your Jenkins address. For example:
   `http://localhost:8080`
3. Log in with the username and password from your instructor.
4. Stop when you see the Jenkins dashboard.

If the login does not work, ask your instructor. This guide cannot reset your
Jenkins password.

---

## Step 2 — Check that Jenkins can use Docker

**Skip this step if your instructor says Jenkins is already configured.**

This step is for your own lab VM where you can use `sudo`.

Run these three commands one at a time:

```bash
sudo usermod -aG docker jenkins
```

```bash
sudo systemctl restart jenkins
```

```bash
sudo -u jenkins docker run --rm hello-world
```

You should see this at the end:

```text
Hello from Docker!
```

If you see **"Hello from Docker!"**, continue to Step 3.

If you see **"permission denied"**:

1. Run the three commands again.
2. Wait 30 seconds.
3. Continue to Step 3.

If Jenkins is running inside Docker, or you do not have `sudo`, skip this step
and ask your instructor to set up Docker access.

---

## Step 3 — Create the pipeline job

Do this in the Jenkins web page.

1. Click **New Item**.
2. In **Enter an item name**, copy and paste:
   `todo-app`
3. Click **Pipeline**.
4. Click **OK**.
5. Find the **Pipeline** section on the page.
6. Change **Definition** to:
   `Pipeline script from SCM`
7. Change **SCM** to:
   `Git`
8. In **Repository URL**, paste the repository link from your instructor.
9. In **Branch Specifier**, copy and paste:
   `*/main`
10. In **Script Path**, copy and paste:
    `Jenkinsfile`
11. Click **Save**.
12. Click **Build Now** on the left side.

A new build appears under **Build History** (for example, `#1`).

> If the name `todo-app` is already taken, use `todo-app-yourname`.
> Use the same name everywhere in this guide.

---

## Step 4 — Wait for the build to finish

1. Click the build number under **Build History**.
2. Click **Console Output** on the left.
3. Scroll to the bottom.
4. Wait for this line:

```text
Finished: SUCCESS
```

The first build can take **5–10 minutes** because Docker must download images.
Later builds are much faster.

If the build says **`Finished: FAILURE`**, go to **Troubleshooting**.

---

## Step 5 — Open the todo app

Open this address in your browser:

```text
http://localhost:8088
```

If Jenkins is on another computer, use that computer's address:

```text
http://<JENKINS-SERVER-IP>:8088
```

You should see a dark page with **"Today's list"** and two demo tasks.

Test the app:

1. Type a task in the box.
2. Click **Add**.
3. Refresh the page (`F5`).
4. Your task should still be there.

If your task is still there after refreshing, the frontend, backend, and
database are all working.

---

## Success checklist

You are finished when all of these are true:

- [ ] The Jenkins build is green and says `Finished: SUCCESS`
- [ ] `http://localhost:8088` opens the todo page
- [ ] You can add a todo
- [ ] The todo is still there after refreshing the page

Take a screenshot of the green Jenkins build and the todo app for your report.

---

## What Jenkins is doing

When you click **Build Now**, Jenkins:

1. Downloads the code from the Git repository.
2. Builds two Docker images: frontend and backend.
3. Starts three containers: frontend, backend, and PostgreSQL.
4. Runs a smoke test (health check + create/toggle/delete a todo).
5. Leaves the app running.

The instructions for Jenkins are in the `Jenkinsfile` file. You do not need to
edit or understand it for this lab.

---

## Build again

To deploy again:

1. Go to Jenkins.
2. Open the `todo-app` job.
3. Click **Build Now**.
4. Wait for `Finished: SUCCESS`.
5. Refresh `http://localhost:8088`.

Your todos are **not** deleted when you rebuild. The database is stored in a
Docker volume.

---

## Useful commands

Only run these if your instructor gave you terminal access to the Jenkins
machine.

### Show the app containers

```bash
docker ps --filter name=todo-app
```

You should see three containers: `todo-app-frontend-1`, `todo-app-backend-1`,
and `todo-app-db-1`.

### Check the API

```bash
curl http://localhost:8088/api/health
```

Expected output:

```text
{"status":"ok"}
```

### Watch the backend logs

```bash
docker logs -f todo-app-backend-1
```

Press `Ctrl+C` to stop watching.

### Stop the app

```bash
docker stop todo-app-frontend-1 todo-app-backend-1 todo-app-db-1
```

To start it again, click **Build Now** in Jenkins.

---

## Troubleshooting

Start by copying the **first red error** from the Jenkins Console Output. That
is usually enough to find the problem below.

### The Jenkins build says `permission denied` for Docker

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

### Jenkins says `docker: command not found`

Docker is not installed on the Jenkins machine. Ask your instructor. Do not try
to install Docker yourself on a shared machine.

### Jenkins says `docker compose: command not found`

Docker Compose v2 is missing. Ask your instructor to install the Docker Compose
plugin.

### The build fails at **Checkout**

Check these three things:

1. **Repository URL** — copy it again from your instructor.
2. **Branch Specifier** — must be exactly `*/main`.
3. **Private repository** — you need credentials from your instructor.

### The build says `Jenkinsfile not found`

Check the job settings:

1. Click **Configure**.
2. Scroll to **Script Path**.
3. It must be exactly:
   `Jenkinsfile`
4. Capital `J`, no spaces, no `.txt` at the end.

### The build fails with `port is already allocated`

Another copy of the app is using port `8088`.

On the Jenkins machine, run:

```bash
docker ps --filter name=todo-app
```

If you see old todo-app containers, stop them:

```bash
docker stop todo-app-frontend-1 todo-app-backend-1 todo-app-db-1
```

Then click **Build Now** again.

### The app page says `502 Bad Gateway`

Wait 30 seconds and refresh. The backend may still be starting.

If it stays broken, run these commands and show the output to your instructor:

```bash
docker ps --filter name=todo-app
```

```bash
docker logs --tail=50 todo-app-backend-1
```

### The app page does not open

Check these:

1. The address uses port **8088**, not 8080.
2. Jenkins and the app are on the same machine.
3. If Jenkins is remote, use the server's IP address, not `localhost`.
4. Your instructor has opened port `8088` on the firewall.

### I do not see the `todo-app` job in Jenkins

- Are you logged in to the correct Jenkins address?
- Did you finish Step 3?
- Refresh the browser page.
- If you named the job something else, look for that name.

### The Jenkins build is still running after 15 minutes

The first build may be downloading large Docker images. Wait a little longer.

If it is still running after 20 minutes, click **Console Output**, copy the last
30 lines, and show them to your instructor.

---

## For the instructor

Before giving this README to students, check:

- [ ] Docker Engine and Docker Compose v2.20+ are installed on each Jenkins VM.
- [ ] Jenkins has the **Git** and **Pipeline** plugins.
- [ ] The `jenkins` OS user can run `docker` (or Jenkins is configured with the
      Docker socket).
- [ ] Port `8088` is open on the firewall.
- [ ] This project is in a Git repository students can read.
- [ ] You have given students the repository URL.
- [ ] Jenkins and the app are on the same machine, or students know the
      server's IP address.

The pipeline builds and runs the stack **on the Jenkins machine**. It does not
need a container registry, SSH, or a cloud account.

If several students share one Jenkins, give each student a different
`APP_PORT` in their copy of the `Jenkinsfile`, and a different job name.

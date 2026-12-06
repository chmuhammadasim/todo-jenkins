pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        skipDefaultCheckout()
        buildDiscarder(logRotator(numToKeepStr: '20'))
        timeout(time: 20, unit: 'MINUTES')
    }

    environment {
        IMAGE_TAG            = "${env.BUILD_NUMBER}"
        APP_PORT             = '8088'
        COMPOSE_PROJECT_NAME = 'todo-app'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Check tools') {
            steps {
                sh '''
                    set -eu
                    command -v docker >/dev/null || {
                        echo "ERROR: docker is not installed or not on PATH." >&2
                        exit 1
                    }
                    command -v curl >/dev/null || {
                        echo "ERROR: curl is required for the smoke test." >&2
                        exit 1
                    }
                    command -v bash >/dev/null || {
                        echo "ERROR: bash is required for the smoke test." >&2
                        exit 1
                    }
                    docker compose version >/dev/null || {
                        echo "ERROR: Docker Compose v2 is required (the 'docker compose' command)." >&2
                        exit 1
                    }
                    echo "Docker:  $(docker --version)"
                    echo "Compose: $(docker compose version)"
                    if ! docker info >/dev/null 2>&1; then
                        echo "ERROR: Jenkins cannot talk to Docker." >&2
                        echo "Add the jenkins user to the docker group and restart Jenkins." >&2
                        docker info || true
                        exit 1
                    fi
                '''
            }
        }

        stage('Build images') {
            steps {
                sh '''
                    set -eu
                    docker compose build --pull
                    echo "Images built with tag $IMAGE_TAG."
                '''
            }
        }

        stage('Deploy stack') {
            steps {
                sh '''
                    set -eu
                    # Creates or recreates every service and waits for healthchecks.
                    docker compose up -d --remove-orphans --wait --wait-timeout 180
                    docker compose ps
                '''
            }
        }

        stage('Verify deployment') {
            steps {
                sh '''
                    set -eu
                    PORT=$(docker compose port frontend 80 | head -n1 | sed 's/.*://')
                    bash scripts/smoke-test.sh "http://localhost:$PORT"
                '''
            }
        }
    }

    post {
        success {
            echo "Todo app is deployed. Open http://<jenkins-host>:${env.APP_PORT} (or http://localhost:${env.APP_PORT} on the Jenkins machine)."
        }
        failure {
            sh '''
                docker compose ps || true
                docker compose logs --tail=100 || true
            '''
        }
    }
}

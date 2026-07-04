// Jenkins declarative pipeline:
//   1. Build backend + frontend Docker images
//   2. Push to Docker Hub
//   3. Deploy to Kubernetes via kubectl
//
// Required Jenkins credentials (configure in Jenkins > Manage Credentials):
//   dockerhub-credentials  - Username/Password type, Docker Hub login
//   kubeconfig-credentials - Secret file type, kubeconfig for target cluster
//
// Required Jenkins plugins: Docker Pipeline, Kubernetes CLI

pipeline {
    agent any

    environment {
        DOCKERHUB_USER = 'yourdockerhubuser'
        BACKEND_IMAGE  = "${DOCKERHUB_USER}/ecommerce-backend"
        FRONTEND_IMAGE = "${DOCKERHUB_USER}/ecommerce-frontend"
        IMAGE_TAG      = "${env.BUILD_NUMBER}"
        K8S_NAMESPACE  = 'ecommerce'
    }

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }

    stages {

        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Build Backend Image') {
            steps {
                script {
                    docker.build("${BACKEND_IMAGE}:${IMAGE_TAG}", "./backend")
                }
            }
        }

        stage('Build Frontend Image') {
            steps {
                script {
                    docker.build(
                        "${FRONTEND_IMAGE}:${IMAGE_TAG}",
                        "--build-arg REACT_APP_API_BASE_URL=/api ./frontend"
                    )
                }
            }
        }

        stage('Push Images to Docker Hub') {
            steps {
                script {
                    docker.withRegistry('https://index.docker.io/v1/', 'dockerhub-credentials') {
                        docker.image("${BACKEND_IMAGE}:${IMAGE_TAG}").push()
                        docker.image("${BACKEND_IMAGE}:${IMAGE_TAG}").push('latest')
                        docker.image("${FRONTEND_IMAGE}:${IMAGE_TAG}").push()
                        docker.image("${FRONTEND_IMAGE}:${IMAGE_TAG}").push('latest')
                    }
                }
            }
        }

        stage('Deploy to Kubernetes') {
            steps {
                withCredentials([file(credentialsId: 'kubeconfig-credentials', variable: 'KUBECONFIG')]) {
                    sh """
                        kubectl set image deployment/backend backend=${BACKEND_IMAGE}:${IMAGE_TAG} -n ${K8S_NAMESPACE}
                        kubectl set image deployment/frontend frontend=${FRONTEND_IMAGE}:${IMAGE_TAG} -n ${K8S_NAMESPACE}
                        kubectl rollout status deployment/backend -n ${K8S_NAMESPACE} --timeout=180s
                        kubectl rollout status deployment/frontend -n ${K8S_NAMESPACE} --timeout=180s
                    """
                }
            }
        }
    }

    post {
        success {
            echo "Deployment succeeded - backend & frontend running tag ${IMAGE_TAG}"
        }
        failure {
            echo "Pipeline failed - check the stage logs above. No rollback is automatic; use 'kubectl rollout undo' manually if needed."
        }
        always {
            sh 'docker image prune -f || true'
        }
    }
}

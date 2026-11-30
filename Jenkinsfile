def agentLabel = 'build-fe'
def mainBranch = 'main'
def isMergeRequest = env.CHANGE_ID != null
def runsSonarqube = env.BRANCH_NAME == mainBranch || env.CHANGE_TARGET == mainBranch
def publishes = env.BRANCH_NAME == mainBranch && env.CHANGE_ID == null
def affectedPackages = []
def statuses = [:]

def slackChannelId = 'C09NZ6PJU9M'
def sendsSlack = env.BRANCH_NAME == mainBranch || isMergeRequest
def slackThreads = []

def npmTokenCredentialId = 'sdks-npm-publish-token'
def tagPushCredentialId = 'sdks-gitlab-tag-push'

pipeline {
    agent { label agentLabel }

    options {
        disableConcurrentBuilds(abortPrevious: env.CHANGE_ID != null)
    }

    stages {
        stage('Install') {
            steps {
                script {
                    updateGitlabCommitStatus name: 'sdks', state: 'running'
                    withStatus(statuses) {
                        // Jenkins checks out with core.hooksPath=/dev/null, which fails the prepare script's lefthook install.
                        sh 'git config --unset-all --local core.hooksPath || true'
                        sh 'infra/ci-run.sh pnpm install --frozen-lockfile'
                    }
                }
            }
        }

        stage('Check Changes') {
            steps {
                script {
                    withStatus(statuses) {
                        def base = changeBase()
                        affectedPackages = sh(
                            script: "infra/ci-run.sh infra/affected-packages.sh ${base}",
                            returnStdout: true
                        ).trim().tokenize('\n')
                        echo "Affected packages: ${affectedPackages ? affectedPackages.join(', ') : 'none'}"
                    }

                    if (!affectedPackages) {
                        echo 'No package is affected by these changes. Nothing to check.'
                        if (publishes) {
                            planStatuses(statuses, ['Publish'])
                        }
                        return
                    }

                    def stages = ['Lint & Format', 'Check Types', 'Unit Tests', 'Build']
                    if (runsSonarqube) {
                        stages << 'Sonarqube'
                    }
                    if (isMergeRequest) {
                        stages << 'Commit messages'
                    }
                    if (publishes) {
                        stages << 'Publish'
                    }
                    planStatuses(statuses, stages)

                    if (sendsSlack) {
                        slackThreads = startSlackThreads([slackChannelId])
                    }
                }
            }
        }

        stage('Checks') {
            when {
                expression { affectedPackages }
            }
            parallel {
                stage('Lint & Format') {
                    steps {
                        script {
                            withStatus(statuses) { runTurbo('lint:check format:check', affectedPackages) }
                        }
                    }
                }

                stage('Check Types') {
                    steps {
                        script {
                            withStatus(statuses) { runTurbo('check-types', affectedPackages) }
                        }
                    }
                }

                stage('Unit Tests') {
                    steps {
                        script {
                            withStatus(statuses) { runTurbo('test', affectedPackages) }
                        }
                    }
                }
            }
        }

        stage('Build') {
            when {
                expression { affectedPackages }
            }
            steps {
                script {
                    withStatus(statuses) { runTurbo('build', affectedPackages) }
                }
            }
        }

        stage('Sonarqube') {
            when {
                expression { runsSonarqube && affectedPackages }
            }
            steps {
                script {
                    withStatus(statuses) {
                        def scans = [:]
                        for (int i = 0; i < affectedPackages.size(); i++) {
                            def packageDir = affectedPackages[i]
                            scans[packageDir] = {
                                withEnv(["PACKAGE_DIR=${packageDir}"]) {
                                    sh 'infra/sonarqube.sh'
                                }
                            }
                        }
                        parallel scans
                    }
                }
            }
        }

        stage('Commit messages') {
            when {
                expression { isMergeRequest && affectedPackages }
            }
            steps {
                script {
                    withStatus(statuses) {
                        sh "infra/ci-run.sh infra/check-commit-messages.sh origin/${env.CHANGE_TARGET}"
                    }
                }
            }
        }

        stage('Publish') {
            when {
                expression { publishes }
            }
            steps {
                script {
                    withStatus(statuses) {
                        def bumpedPackages = sh(
                            script: 'infra/ci-run.sh infra/version-bumps.sh',
                            returnStdout: true
                        ).trim().tokenize('\n')
                        if (!bumpedPackages) {
                            echo 'No version bump'
                            return
                        }
                        echo "Bumped packages: ${bumpedPackages.join(', ')}"

                        def unbuiltPackages = bumpedPackages - affectedPackages
                        if (unbuiltPackages) {
                            runTurbo('build', unbuiltPackages)
                        }

                        def publishStatus = 0
                        withCredentials([string(credentialsId: npmTokenCredentialId, variable: 'NPM_TOKEN')]) {
                            publishStatus = sh(
                                script: "infra/ci-run.sh infra/publish.sh ${bumpedPackages.join(' ')} > published.txt",
                                returnStatus: true
                            )
                        }
                        def published = readFile('published.txt').trim().tokenize('\n')
                        sh 'rm -f published.txt'
                        echo "Published: ${published.join(', ')}"

                        if (published) {
                            withCredentials([gitUsernamePassword(credentialsId: tagPushCredentialId)]) {
                                def tags = []
                                for (int i = 0; i < published.size(); i++) {
                                    sh "git tag '${published[i]}' ${env.GIT_COMMIT}"
                                    tags << "'refs/tags/${published[i]}'".toString()
                                }
                                sh "git push https://${repoPath()}.git ${tags.join(' ')}"
                            }

                            slackSend(channel: slackChannelId, color: 'good', message: publishMessage(published))
                        }

                        if (publishStatus != 0) {
                            error('pnpm publish failed')
                        }
                    }
                }
            }
        }
    }

    post {
        always {
            script {
                cancelUnfinishedStatuses(statuses)
                updateGitlabCommitStatus name: 'sdks', state: currentBuild.currentResult == 'SUCCESS' ? 'success' : 'failed'
            }
        }
        success {
            script {
                finishSlackThreads(slackThreads, 'success')
            }
        }
        failure {
            script {
                finishSlackThreads(slackThreads, 'failure')
            }
        }
    }
}

def changeBase() {
    if (env.CHANGE_TARGET) {
        return "origin/${env.CHANGE_TARGET}"
    }
    if (!env.GIT_PREVIOUS_SUCCESSFUL_COMMIT) {
        echo 'No prior successful build or MR target found. Treating every package as affected.'
        return ''
    }
    def isReachable = sh(
        script: "git cat-file -e ${env.GIT_PREVIOUS_SUCCESSFUL_COMMIT}^{commit}",
        returnStatus: true
    ) == 0
    if (!isReachable) {
        echo "Previous successful commit ${env.GIT_PREVIOUS_SUCCESSFUL_COMMIT} no longer reachable (likely force-push). Treating every package as affected."
        return ''
    }
    return env.GIT_PREVIOUS_SUCCESSFUL_COMMIT
}

def runTurbo(String tasks, List packages) {
    def filters = []
    for (int i = 0; i < packages.size(); i++) {
        filters << "--filter=./packages/${packages[i]}".toString()
    }
    sh "infra/ci-run.sh pnpm exec turbo run ${tasks} --only ${filters.join(' ')} --continue --cache=local:,remote: --output-logs=errors-only"
}

def withStatus(Map statuses, Closure body) {
    def name = env.STAGE_NAME
    statuses[name] = 'running'
    updateGitlabCommitStatus name: name, state: 'running'
    try {
        body()
    } catch (error) {
        statuses[name] = 'failed'
        updateGitlabCommitStatus name: name, state: 'failed'
        recordFailedStage()
        throw error
    }
    statuses[name] = 'success'
    updateGitlabCommitStatus name: name, state: 'success'
}

def planStatuses(Map statuses, List names) {
    for (int i = 0; i < names.size(); i++) {
        statuses[names[i]] = 'pending'
        updateGitlabCommitStatus name: names[i], state: 'pending'
    }
}

def cancelUnfinishedStatuses(Map statuses) {
    def names = statuses.keySet() as List
    for (int i = 0; i < names.size(); i++) {
        if (statuses[names[i]] in ['pending', 'running']) {
            statuses[names[i]] = 'canceled'
            updateGitlabCommitStatus name: names[i], state: 'canceled'
        }
    }
}

def recordFailedStage() {
    def stages = (env.FAILED_STAGES ?: '').tokenize(',')
    if (!stages.contains(env.STAGE_NAME)) {
        stages << env.STAGE_NAME
        env.FAILED_STAGES = stages.join(',')
    }
}

def startSlackThreads(List channels) {
    def message = env.CHANGE_ID ? mergeRequestStartMessage() : branchStartMessage()
    def threads = []
    for (int i = 0; i < channels.size(); i++) {
        def response = slackSend(channel: channels[i], color: 'warning', message: message)
        threads << (response?.threadId ?: channels[i])
    }
    return threads
}

def branchStartMessage() {
    env.GIT_COMMIT_MSG = sh(script: 'git log -1 --pretty=%B ${GIT_COMMIT}', returnStdout: true).trim()
    env.GIT_COMMIT_ID = sh(script: 'git log -1 --pretty=%h ${GIT_COMMIT}', returnStdout: true).trim()
    env.GIT_COMMIT_AUTHOR = sh(script: 'git log -1 --pretty=%cn ${GIT_COMMIT}', returnStdout: true).trim()
    env.GIT_REPO = scm.getUserRemoteConfigs()[0].getUrl()
    env.JENKINS_JOB = jobName()
    env.PR_DETAILS_FILE = "/tmp/ci_${env.JENKINS_JOB}_${env.BRANCH_NAME}_${env.GIT_COMMIT_ID}.txt"

    def hasPrDetails = sh(script: 'python3 /var/lib/jenkins/custom/scripts/pr_description_fetch.py && test -f "${PR_DETAILS_FILE}"', returnStatus: true) == 0
    env.PR_DESCRIPTION = hasPrDetails ? sh(script: 'cat ${PR_DETAILS_FILE} | jq -r .mr_desc', returnStdout: true).trim() : 'NA'
    env.PR_MERGED_BY = hasPrDetails ? sh(script: 'cat ${PR_DETAILS_FILE} | jq -r .mr_mergedBy', returnStdout: true).trim() : 'NA'
    env.PR_REVIEWERS = hasPrDetails ? sh(script: 'cat ${PR_DETAILS_FILE} | jq -r .mr_reviewers', returnStdout: true).trim() : 'NA'
    sh(script: 'rm -f ${PR_DETAILS_FILE}')

    return """
        *${env.JOB_NAME} - BUILD #${env.BUILD_ID} STARTED*
        *BUILD_URL:* ${env.BUILD_URL}
        *REPO:* https://${repoPath()}
        *BRANCH:* ${env.BRANCH_NAME}
        *COMMIT_ID:* ${env.GIT_COMMIT_ID}
        *COMMIT_MESSAGE:* ${env.GIT_COMMIT_MSG}
        *AUTHOR:* ${env.GIT_COMMIT_AUTHOR}
        *MERGED_BY:* ${env.PR_MERGED_BY}
        *REVIEWERS:* ${env.PR_REVIEWERS}
        *DESCRIPTION:* ${env.PR_DESCRIPTION}
        """
}

def mergeRequestStartMessage() {
    def headCommit = sh(script: 'if git rev-parse -q --verify HEAD^2 >/dev/null; then git rev-parse HEAD^1; else git rev-parse HEAD; fi', returnStdout: true).trim()
    def commitId = sh(script: "git log -1 --pretty=%h ${headCommit}", returnStdout: true).trim()
    def commitMessage = sh(script: "git log -1 --pretty=%B ${headCommit}", returnStdout: true).trim()

    return """
        *${env.JOB_NAME} - BUILD #${env.BUILD_ID} STARTED*
        *BUILD_URL:* ${env.BUILD_URL}
        *REPO:* https://${repoPath()}
        *MR:* !${env.CHANGE_ID} ${env.CHANGE_TITLE}
        *MR_URL:* ${env.CHANGE_URL}
        *BRANCH:* ${env.CHANGE_BRANCH} -> ${env.CHANGE_TARGET}
        *COMMIT_ID:* ${commitId}
        *COMMIT_MESSAGE:* ${commitMessage}
        *AUTHOR:* ${env.CHANGE_AUTHOR_DISPLAY_NAME ?: env.CHANGE_AUTHOR}
        """
}

def repoPath() {
    return scm.getUserRemoteConfigs()[0].getUrl().split('@')[1].replace(':', '/').replace('.git', '')
}

def publishMessage(List published) {
    return """
        *${env.JOB_NAME} - #${env.BUILD_ID} PUBLISHED TO NPM*
        *BUILD_URL:* ${env.BUILD_URL}
        *COMMIT_ID:* ${env.GIT_COMMIT}
        *PACKAGES:* ${published.join(', ')}
        """
}

def finishSlackThreads(List threads, String outcome) {
    def color
    def message
    if (outcome == 'success') {
        color = 'good'
        message = """
        *${env.JOB_NAME} - #${env.BUILD_ID} SUCCESS after ${currentBuild.duration / 1000} sec*
        *BUILD_URL:* ${env.BUILD_URL}
        """
    } else {
        color = 'danger'
        def failedStage = env.FAILED_STAGES ? env.FAILED_STAGES.tokenize(',').join(', ') : 'Pipeline'
        message = """
        *${env.JOB_NAME} - ${failedStage} - #${env.BUILD_ID} FAILED*
        *BUILD_URL:* ${env.BUILD_URL}
        """
    }

    for (int i = 0; i < threads.size(); i++) {
        slackSend(channel: threads[i], color: color, message: message)
    }
}

def jobName() {
    def parts = env.JOB_NAME.minus(env.BRANCH_NAME).split('/')
    return parts.size() >= 1 ? parts[parts.size() - 1] : 'unknown'
}

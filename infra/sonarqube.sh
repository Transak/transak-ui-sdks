#!/bin/bash

# SonarQube scan for one package, fed by the coverage report its Unit Tests run wrote.
# The root Jenkinsfile sets PACKAGE_DIR, the package's folder under packages/.

set -e

: "${PACKAGE_DIR:?}"

sonarqube_url="https://sonar.transak.io"
git_commit=$(git rev-parse --short HEAD)
git_commit_message=$(git log -1 --pretty=%B "${git_commit}")

if [[ $git_commit_message == *"Hotfix"* ]]; then
  echo "Hotfix found in commit message. Skipping SonarQube analysis."
  exit 0
fi

scan_args=(
  -Dsonar.projectKey="sdks-${PACKAGE_DIR}"
  -Dsonar.projectVersion="${git_commit}"
  -Dsonar.projectBaseDir="/usr/src/packages/${PACKAGE_DIR}"
  -Dsonar.working.directory="/tmp/scannerwork"
  -Dsonar.sources=src
  -Dsonar.exclusions="src/**/*.test.*"
  -Dsonar.tests=src
  -Dsonar.test.inclusions="src/**/*.test.*"
  -Dsonar.javascript.lcov.reportPaths=coverage/lcov.info
  -Dsonar.coverage.exclusions="src/**/*.types.*,src/**/*.test.*,src/**/index.ts"
  -Dsonar.qualitygate.wait=true
)

if [[ -n "${CHANGE_ID}" || "${JOB_NAME}" == *"merge-requests"* ]]; then
  scan_args+=(
    -Dsonar.pullrequest.branch="${CHANGE_BRANCH}"
    -Dsonar.pullrequest.key="$(echo "${BRANCH_NAME}" | cut -d- -f2)"
    -Dsonar.pullrequest.base="${GITLAB_OA_TARGET_BRANCH:-${CHANGE_TARGET}}"
  )
else
  scan_args+=(-Dsonar.branch.name="${BRANCH_NAME}")
fi

docker run \
  --rm \
  -e SONAR_HOST_URL="${sonarqube_url}" \
  -e SONAR_TOKEN="${SONARQUBE_TOKEN}" \
  -v /tmp/sonar-cache:/tmp/sonar \
  -v "${PWD}:/usr/src" \
  sonarsource/sonar-scanner-cli:"${SONARQUBE_CLI_SCANNER_TAG}" \
  "${scan_args[@]}"

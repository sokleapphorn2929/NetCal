const DEVOPS_SCENARIOS_BILINGUAL = [
  {
    id: 'devops-docker-bridge',
    code: 'DEV-201',
    difficulty: 'beginner',
    track: {
      en: 'Docker & Container Networking',
      km: 'Docker និងបណ្តាញ Container',
    },
    title: {
      en: 'Nginx Container Returns 502 Bad Gateway',
      km: 'Nginx Container បង្ហាញកំហុស 502 Bad Gateway',
    },
    architectureSummary:
      'Browser (:80) ---> [netcal_proxy (Nginx Container)] ==x==> [netcal_api (Node :3000)] on bridge: app-net',
    userSymptom: {
      en: '“Both our Nginx and Node.js API containers show Up in docker ps, so why does http://localhost:8080 return 502 Bad Gateway?”',
      km: '«Container Nginx និង Node.js API ទាំងពីរសុទ្ធតែបង្ហាញថា Up ក្នុង docker ps ប៉ុន្តែហេតុអ្វីពេលចូល http://localhost:8080 បែរជាចេញ 502 Bad Gateway?»',
    },
    hint: {
      en: 'Inside a container, `localhost` refers to that container itself — NOT the host machine or sibling containers.',
      km: 'នៅក្នុង Container ពាក្យថា `localhost` សំដៅលើ Container ខ្លួនឯងប៉ុណ្ណោះ — មិនមែនម៉ាស៊ីនមេ ឬ Container ផ្សេងទៀតទេ។',
    },
    configSnippet: {
      filename: 'nginx/default.conf & docker-compose.yml',
      code: `# docker-compose.yml
services:
  proxy:
    image: nginx:alpine
    ports: ["8080:80"]
    networks: [app-net]
  api:
    image: node:20-alpine
    expose: ["3000"]
    networks: [app-net]

# nginx/default.conf
location /api/ {
  proxy_pass http://localhost:3000;  # <-- Look closely!
}`,
    },
    commands: [
      {
        cmd: 'docker ps',
        aliases: ['docker container ls'],
        description: {
          en: 'List running containers and port mappings',
          km: 'បង្ហាញបញ្ជី Container ដែលកំពុងដំណើរការ និង Port',
        },
        output: `CONTAINER ID   IMAGE          STATUS         PORTS                  NAMES
a19c22f109b2   nginx:alpine   Up 6 minutes   0.0.0.0:8080->80/tcp   netcal_proxy
f82b19d4401a   node:20-alpine Up 6 minutes   3000/tcp               netcal_api`,
      },
      {
        cmd: 'docker logs netcal_proxy --tail 5',
        aliases: ['docker logs proxy', 'docker logs netcal_proxy'],
        description: {
          en: 'Check Nginx error log inside proxy container',
          km: 'ពិនិត្យកំណត់ហេតុ Error ក្នុង Nginx proxy container',
        },
        output: `2026/12/18 04:12:09 [error] 29#29: *4 connect() failed (111: Connection refused) while connecting to upstream, client: 172.18.0.1, server: localhost, request: "GET /api/health HTTP/1.1", upstream: "http://127.0.0.1:3000/api/health"`,
      },
      {
        cmd: 'docker exec netcal_proxy getent hosts api',
        aliases: ['getent hosts api', 'ping api'],
        description: {
          en: 'Test Docker internal DNS resolution for service name `api`',
          km: 'តេស្តការបកប្រែឈ្មោះសេវាកម្ម `api` តាម Docker DNS ខាងក្នុង',
        },
        output: `172.18.0.3      api`,
      },
      {
        cmd: 'docker exec netcal_proxy wget -qO- http://api:3000/health',
        aliases: ['curl http://api:3000/health'],
        description: {
          en: 'Test direct connection from proxy container to `api:3000`',
          km: 'តេស្តការភ្ជាប់ផ្ទាល់ពី proxy container ទៅកាន់ `api:3000`',
        },
        output: `{"status":"ok","service":"netcal-api","uptime":361}`,
      },
    ],
    rootCauseOptions: [
      {
        id: 'rc-localhost',
        correct: true,
        label: {
          en: 'Nginx uses `proxy_pass http://localhost:3000`, which tries to connect inside the Nginx container instead of `http://api:3000`',
          km: 'Nginx កំណត់ `proxy_pass http://localhost:3000` ដែលភ្ជាប់ទៅក្នុងខ្លួន Nginx ផ្ទាល់ ជំនួសឱ្យឈ្មោះសេវាកម្ម `http://api:3000`',
        },
      },
      {
        id: 'rc-api-crashed',
        correct: false,
        label: {
          en: 'The Node.js API container crashed and exited',
          km: 'Node.js API container បានគាំង ហើយបិទដំណើរការ',
        },
      },
      {
        id: 'rc-host-port',
        correct: false,
        label: {
          en: 'Port 8080 on the host machine is blocked by Nginx',
          km: 'ច្រក 8080 នៅលើម៉ាស៊ីនមេត្រូវបានបិទ',
        },
      },
      {
        id: 'rc-dns-broken',
        correct: false,
        label: {
          en: 'Docker Compose bridge DNS is disabled',
          km: 'មុខងារ Docker Compose bridge DNS ត្រូវបានបិទ',
        },
      },
    ],
    remediationOptions: [
      {
        id: 'rem-service-dns',
        correct: true,
        label: {
          en: 'Change Nginx config to `proxy_pass http://api:3000;` so it resolves the `api` container via Docker bridge DNS',
          km: 'ប្តូរការកំណត់ Nginx ទៅ `proxy_pass http://api:3000;` ដើម្បីភ្ជាប់ទៅ `api` container តាម Docker DNS',
        },
      },
      {
        id: 'rem-expose-all',
        correct: false,
        label: {
          en: 'Publish port `3000:3000` publicly and keep `localhost:3000` inside Nginx',
          km: 'បើក port `3000:3000` ជាសាធារណៈ ហើយរក្សា `localhost:3000` ក្នុង Nginx ដដែល',
        },
      },
      {
        id: 'rem-restart-docker',
        correct: false,
        label: {
          en: 'Restart the Docker daemon and rebuild the Node image',
          km: 'ចាប់ផ្តើម Docker daemon ឡើងវិញ ហើយ Build Node image សាជាថ្មី',
        },
      },
      {
        id: 'rem-change-80',
        correct: false,
        label: {
          en: 'Change Nginx listen port from 80 to 3000',
          km: 'ប្តូរច្រកស្តាប់របស់ Nginx ពី 80 ទៅ 3000',
        },
      },
    ],
    debrief: {
      checklist: {
        en: [
          'Verify Containers Are Running: `docker ps` showed both `netcal_proxy` and `netcal_api` were Up.',
          'Read Upstream Error Logs: Nginx logs revealed it tried `127.0.0.1:3000` and got Connection Refused.',
          'Verify Bridge DNS: `getent hosts api` and `wget http://api:3000/health` proved `api:3000` works.',
        ],
        km: [
          'ពិនិត្យស្ថានភាព Container៖ `docker ps` បង្ហាញថាទាំង `netcal_proxy` និង `netcal_api` កំពុងដំណើរការ។',
          'អាន Error Log៖ កំណត់ហេតុ Nginx បង្ហាញថាវាបានព្យាយាមភ្ជាប់ទៅ `127.0.0.1:3000` ហើយត្រូវបានបដិសេធ។',
          'តេស្ត Docker DNS៖ `getent hosts api` និង `wget http://api:3000/health` បញ្ជាក់ថា `api:3000` ដំណើរការត្រឹមត្រូវ។',
        ],
      },
      keyClues: {
        en: [
          'Nginx upstream log literally printed `upstream: "http://127.0.0.1:3000/api/health"`.',
          'Service-to-service traffic inside Docker Compose uses the service name (`api`), not `localhost`.',
        ],
        km: [
          'កំណត់ហេតុ Nginx បង្ហាញច្បាស់ថា `upstream: "http://127.0.0.1:3000/api/health"`។',
          'ការទាក់ទងរវាង Container ក្នុង Docker Compose ត្រូវប្រើឈ្មោះសេវាកម្ម (`api`) មិនមែន `localhost` ទេ។',
        ],
      },
      commonPitfalls: {
        en: [
          'Assuming `localhost` inside a container points to the host machine.',
          'Hardcoding container IP addresses (like `172.18.0.3`), which change whenever containers recreate.',
        ],
        km: [
          'ស្មានថា `localhost` នៅក្នុង Container សំដៅទៅម៉ាស៊ីនមេ (Host)។',
          'សរសេរ IP ថេររបស់ Container (ដូចជា `172.18.0.3`) ដែលនឹងផ្លាស់ប្តូរពេលបង្កើត Container ឡើងវិញ។',
        ],
      },
      takeaway: {
        en: 'Each Docker container has its own loopback (`127.0.0.1`). Always use the Docker Compose service name for internal container communication.',
        km: 'Container នីមួយៗមាន `127.0.0.1` ផ្ទាល់ខ្លួន។ ត្រូវប្រើឈ្មោះសេវាកម្ម Docker Compose ជានិច្ចសម្រាប់ការទំនាក់ទំនងរវាង Container។',
      },
    },
  },
  {
    id: 'devops-cicd-pipeline',
    code: 'DEV-202',
    difficulty: 'beginner',
    track: {
      en: 'CI/CD Pipeline & Secrets Hygiene',
      km: 'CI/CD Pipeline និងសុវត្ថិភាពអថេរសម្ងាត់',
    },
    title: {
      en: 'CI Pipeline Fails on Tests & Leaks API Secret',
      km: 'CI Pipeline បរាជ័យនៅដំណាក់កាល Test និងលេចធ្លាយ API Secret',
    },
    architectureSummary:
      'Git Push (main) ---> [CI Runner: Lint ✅ -> Test ❌] --x--> [Container Registry] --x--> [Prod Deploy]',
    userSymptom: {
      en: '“Every pull request fails at the `unit-test` stage, and security scanning flagged our `.github/workflows/ci.yml` file for exposing a staging token.”',
      km: '«រាល់ Pull Request សុទ្ធតែបរាជ័យនៅដំណាក់កាល `unit-test` ហើយប្រព័ន្ធស្កេនសុវត្ថិភាពបានព្រមានថាឯកសារ `.github/workflows/ci.yml` បង្ហាញ Token ជាសាធារណៈ។»',
    },
    hint: {
      en: 'Check why `npm test` fails in CI logs (missing env var) and look at how `API_TOKEN` is written in YAML.',
      km: 'សូមពិនិត្យមូលហេតុដែល `npm test` បរាជ័យក្នុង CI Logs (ខ្វះអថេរបរិស្ថាន) និងមើលរបៀបសរសេរ `API_TOKEN` ក្នុង YAML។',
    },
    configSnippet: {
      filename: '.github/workflows/ci.yml',
      code: `jobs:
  build-and-test:
    runs-on: ubuntu-latest
    env:
      API_TOKEN: "sk_live_99128_hardcoded_secret"  # <-- Security alert!
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm run lint
      - run: npm test   # Fails: JWT_SECRET is undefined!`,
    },
    commands: [
      {
        cmd: 'ci status',
        aliases: ['gh run list', 'pipeline status'],
        description: {
          en: 'View current CI/CD pipeline stage status',
          km: 'មើលស្ថានភាពដំណាក់កាលនីមួយៗនៃ CI/CD Pipeline',
        },
        output: `Pipeline #418 (branch: main)
  [PASS] 1. checkout & npm ci     (18s)
  [PASS] 2. npm run lint          (6s)
  [FAIL] 3. npm test              (exit code 1)
  [SKIP] 4. docker build & push   (blocked by stage 3)
  [SKIP] 5. deploy production     (blocked)`,
      },
      {
        cmd: 'ci logs unit-test',
        aliases: ['gh run view --log-failed', 'cat test.log'],
        description: {
          en: 'Inspect failed unit-test runner logs',
          km: 'ពិនិត្យកំណត់ហេតុនៃដំណាក់កាល unit-test ដែលបរាជ័យ',
        },
        output: `> netcal-api@1.2.0 test
> vitest run
FAIL src/auth.test.js
  Error: Missing required environment variable: JWT_SECRET
  at validateConfig (src/config.js:12:11)`,
      },
      {
        cmd: 'gitleaks detect --source .github/workflows/ci.yml',
        aliases: ['secret scan', 'trufflehog'],
        description: {
          en: 'Run secret scanner on CI workflow YAML',
          km: 'ស្កេនរកព័ត៌មានសម្ងាត់ដែលសរសេរផ្ទាល់ក្នុងឯកសារ YAML',
        },
        output: `FINDING [HIGH]: Hardcoded secret detected in .github/workflows/ci.yml:5
  Key: API_TOKEN = "sk_live_99128_hardcoded_secret"
  Recommendation: Rotate token immediately and reference \${{ secrets.API_TOKEN }}`,
      },
    ],
    rootCauseOptions: [
      {
        id: 'rc-env-secret',
        correct: true,
        label: {
          en: 'Test stage lacks `JWT_SECRET` env var, and `API_TOKEN` is hardcoded in plaintext inside Git-tracked YAML',
          km: 'ដំណាក់កាល Test ខ្វះអថេរ `JWT_SECRET` ហើយ `API_TOKEN` ត្រូវបានសរសេរផ្ទាល់ជាអក្សរធម្មតាក្នុងឯកសារ YAML',
        },
      },
      {
        id: 'rc-npm-ci',
        correct: false,
        label: {
          en: '`npm ci` failed to install dependencies on Ubuntu runner',
          km: '`npm ci` បរាជ័យក្នុងការដំឡើងកញ្ចប់កម្មវិធីលើ Ubuntu runner',
        },
      },
      {
        id: 'rc-registry-down',
        correct: false,
        label: {
          en: 'Container Registry is offline so Docker build was skipped',
          km: 'Container Registry បិទដំណើរការ ទើបរំលង Docker build',
        },
      },
      {
        id: 'rc-lint-fail',
        correct: false,
        label: {
          en: 'ESLint syntax errors blocked the build',
          km: 'កំហុសវេយ្យាករណ៍ ESLint បានរាំងស្ទះការ Build',
        },
      },
    ],
    remediationOptions: [
      {
        id: 'rem-secrets-env',
        correct: true,
        label: {
          en: 'Rotate the leaked token, use `${{ secrets.API_TOKEN }}`, and supply `JWT_SECRET` via CI secrets/test env',
          km: 'ប្តូរ Token ដែលលេចធ្លាយចោល ប្រើ `${{ secrets.API_TOKEN }}` និងផ្តល់ `JWT_SECRET` តាមរយៈ CI Secrets',
        },
      },
      {
        id: 'rem-skip-tests',
        correct: false,
        label: {
          en: 'Remove `npm test` from the CI workflow so deployments pass faster',
          km: 'លុប `npm test` ចេញពី CI Workflow ដើម្បីឱ្យការ Deploy ឆ្លងកាត់លឿន',
        },
      },
      {
        id: 'rem-commit-env',
        correct: false,
        label: {
          en: 'Commit a `.env` production file directly into Git',
          km: 'Commit ឯកសារ `.env` ផលិតកម្មចូលទៅក្នុង Git ដោយផ្ទាល់',
        },
      },
      {
        id: 'rem-disable-scan',
        correct: false,
        label: {
          en: 'Disable the gitleaks security scanner in the repository',
          km: 'បិទមុខងារស្កេនសុវត្ថិភាព gitleaks ក្នុង Repository',
        },
      },
    ],
    debrief: {
      checklist: {
        en: [
          'Check Stage Summary: Lint passed, but stage 3 (`npm test`) exited with code 1 and blocked build/deploy.',
          'Read Runner Logs: `validateConfig` threw because `JWT_SECRET` was missing in the CI environment.',
          'Audit YAML Secrets: Secret scanner flagged hardcoded `API_TOKEN` in `.github/workflows/ci.yml`.',
        ],
        km: [
          'ពិនិត្យដំណាក់កាល Pipeline៖ Lint ឆ្លងកាត់ ប៉ុន្តែដំណាក់កាលទី ៣ (`npm test`) បរាជ័យ និងរាំងស្ទះការ Build/Deploy។',
          'អាន Runner Logs៖ កម្មវិធីបោះ Error ព្រោះខ្វះ `JWT_SECRET` ក្នុងបរិយាកាស CI។',
          'ពិនិត្យសុវត្ថិភាព YAML៖ ឧបករណ៍ស្កេនរកឃើញ `API_TOKEN` សរសេរផ្ទាល់ក្នុង `.github/workflows/ci.yml`។',
        ],
      },
      keyClues: {
        en: [
          'CI runners start with a clean OS — local `.env` files (gitignored) do not exist in CI.',
          'Once a secret is pushed to Git history, deleting the line is not enough; you must rotate the token.',
        ],
        km: [
          'CI Runner ចាប់ផ្តើមពីបរិយាកាសស្អាត — ឯកសារ `.env` លើម៉ាស៊ីនផ្ទាល់ខ្លួនមិនត្រូវបានផ្ញើទៅ CI ទេ។',
          'ពេលលេខសម្ងាត់ត្រូវបាន Push ចូល Git ហើយ ការលុបតែមួយបន្ទាត់មិនគ្រប់គ្រាន់ទេ — ត្រូវប្តូរ Token ថ្មីជាបន្ទាន់។',
        ],
      },
      commonPitfalls: {
        en: [
          'Bypassing failing tests (`continue-on-error: true`) just to make the pipeline green.',
          'Putting real tokens inside `ci.yml` instead of `${{ secrets.* }}`.',
        ],
        km: [
          'រំលង Test ដែលបរាជ័យដើម្បីគ្រាន់តែឱ្យ Pipeline ចេញពណ៌បៃតង។',
          'ដាក់ Token ពិតប្រាកដក្នុង `ci.yml` ជំនួសឱ្យ `${{ secrets.* }}`។',
        ],
      },
      takeaway: {
        en: 'Keep CI pipelines reproducible by injecting non-sensitive test configs cleanly and storing all credentials in encrypted CI Secrets.',
        km: 'រក្សាសុវត្ថិភាព និងភាពត្រឹមត្រូវនៃ CI Pipeline ដោយកំណត់អថេរ Test ឱ្យគ្រប់គ្រាន់ និងផ្ទុករាល់ព័ត៌មានសម្ងាត់ក្នុង CI Secrets។',
      },
    },
  },
  {
    id: 'devops-k8s-service',
    code: 'DEV-203',
    difficulty: 'intermediate',
    track: {
      en: 'Kubernetes Services & Pods',
      km: 'Kubernetes Service និង Pods',
    },
    title: {
      en: 'Kubernetes Pods Running 1/1, Yet Service Refuses Traffic',
      km: 'Kubernetes Pods ដំណើរការ 1/1 ធម្មតា ប៉ុន្តែ Service មិនបញ្ជូនចរាចរណ៍',
    },
    architectureSummary:
      'Ingress ---> [Service: web-svc (:80 -> targetPort?)] ==x==> [Pods: web-deploy (port 8080, label app=web-api)]',
    userSymptom: {
      en: '“All 3 replicas of `web-deploy` show Running and Ready (1/1), yet hitting `web-svc` returns Connection Refused / 0 Endpoints!”',
      km: '«Pod ទាំង ៣ របស់ `web-deploy` បង្ហាញថា Running និង Ready (1/1) ទាំងអស់ ប៉ុន្តែពេលភ្ជាប់ទៅ `web-svc` បែរជាគ្មាន Endpoints និង Connection Refused!»',
    },
    hint: {
      en: 'Compare the Service `selector` and `targetPort` against the Pod template `labels` and `containerPort`.',
      km: 'សូមប្រៀបធៀប `selector` និង `targetPort` របស់ Service ជាមួយ `labels` និង `containerPort` របស់ Pod។',
    },
    configSnippet: {
      filename: 'k8s/web-deploy.yaml & k8s/web-svc.yaml',
      code: `# Deployment Pod Template
metadata:
  labels:
    app: web-api
spec:
  containers:
    - name: web
      ports:
        - containerPort: 8080

# Service Manifest
apiVersion: v1
kind: Service
metadata:
  name: web-svc
spec:
  selector:
    app: web-frontend   # <-- Mismatch #1!
  ports:
    - port: 80
      targetPort: 80    # <-- Mismatch #2!`,
    },
    commands: [
      {
        cmd: 'kubectl get pods --show-labels',
        aliases: ['kubectl get pods', 'k get po'],
        description: {
          en: 'Check Pod readiness and actual labels',
          km: 'ពិនិត្យស្ថានភាព Ready និង Labels ពិតប្រាកដរបស់ Pods',
        },
        output: `NAME                          READY   STATUS    RESTARTS   AGE   LABELS
web-deploy-7c9f8b6d4f-2x9kp   1/1     Running   0          9m    app=web-api
web-deploy-7c9f8b6d4f-8m4lq   1/1     Running   0          9m    app=web-api
web-deploy-7c9f8b6d4f-q7n1z   1/1     Running   0          9m    app=web-api`,
      },
      {
        cmd: 'kubectl get endpoints web-svc',
        aliases: ['kubectl get ep web-svc', 'kubectl describe svc web-svc'],
        description: {
          en: 'Inspect Service endpoints attached to `web-svc`',
          km: 'ពិនិត្យ Endpoints ដែលភ្ជាប់ជាមួយ Service `web-svc`',
        },
        output: `NAME      ENDPOINTS   AGE
web-svc   <none>      9m
# Warning: Service selector app=web-frontend matched 0 Pods!`,
      },
      {
        cmd: 'kubectl logs deployment/web-deploy --tail 3',
        aliases: ['kubectl logs deploy/web-deploy'],
        description: {
          en: 'Confirm which port the app inside the Pod listens on',
          km: 'ផ្ទៀងផ្ទាត់ថាកម្មវិធីក្នុង Pod កំពុងបើកស្តាប់លើច្រកលេខប៉ុន្មាន',
        },
        output: `[INFO] Server listening on 0.0.0.0:8080
[INFO] Health endpoint /readyz returning 200 OK`,
      },
    ],
    rootCauseOptions: [
      {
        id: 'rc-k8s-mismatch',
        correct: true,
        label: {
          en: 'Service selector (`app: web-frontend`) matches 0 Pods (`app: web-api`), and `targetPort: 80` mismatches `containerPort: 8080`',
          km: 'Service selector (`app: web-frontend`) មិនត្រូវនឹង Pod label (`app: web-api`) ហើយ `targetPort: 80` ខុសពី `containerPort: 8080`',
        },
      },
      {
        id: 'rc-crashloop',
        correct: false,
        label: {
          en: 'The Pods are in CrashLoopBackOff due to OOMKilled',
          km: 'Pods កំពុងជាប់ CrashLoopBackOff ដោយសារអស់អង្គចងចាំ RAM',
        },
      },
      {
        id: 'rc-coredns',
        correct: false,
        label: {
          en: 'Cluster CoreDNS crashed',
          km: 'សេវាកម្ម CoreDNS របស់ Cluster បានគាំង',
        },
      },
      {
        id: 'rc-nodeport',
        correct: false,
        label: {
          en: 'Kubernetes Services cannot listen on port 80',
          km: 'Kubernetes Service មិនអាចប្រើច្រក 80 បានទេ',
        },
      },
    ],
    remediationOptions: [
      {
        id: 'rem-fix-k8s',
        correct: true,
        label: {
          en: 'Update `web-svc` selector to `app: web-api` and `targetPort: 8080`, then `kubectl apply`',
          km: 'កែ `web-svc` selector ទៅជា `app: web-api` និង `targetPort: 8080` រួច `kubectl apply`',
        },
      },
      {
        id: 'rem-scale-pods',
        correct: false,
        label: {
          en: 'Scale deployment replicas from 3 to 6',
          km: 'បង្កើនចំនួន Pod replicas ពី ៣ ទៅ ៦',
        },
      },
      {
        id: 'rem-delete-pods',
        correct: false,
        label: {
          en: 'Delete all Pods so Kubernetes restarts them',
          km: 'លុប Pods ទាំងអស់ចោលដើម្បីឱ្យ Kubernetes បង្កើតថ្មី',
        },
      },
      {
        id: 'rem-hostnetwork',
        correct: false,
        label: {
          en: 'Set `hostNetwork: true` on the Pods',
          km: 'បើក `hostNetwork: true` នៅលើ Pods',
        },
      },
    ],
    debrief: {
      checklist: {
        en: [
          'Check Pod Health: `kubectl get pods --show-labels` showed `1/1 Running` with label `app=web-api`.',
          'Check Service Endpoints: `kubectl get endpoints web-svc` showed `<none>` — proving the selector failed.',
          'Verify Container Port: App logs confirmed the server listens on `8080`, not `80`.',
        ],
        km: [
          'ពិនិត្យ Pod៖ `kubectl get pods --show-labels` បង្ហាញ `1/1 Running` ជាមួយ Label `app=web-api`។',
          'ពិនិត្យ Service Endpoints៖ `kubectl get endpoints web-svc` បង្ហាញ `<none>` មានន័យថា Selector រក Pod មិនឃើញ។',
          'ផ្ទៀងផ្ទាត់ Port កម្មវិធី៖ Log បញ្ជាក់ថាកម្មវិធីស្តាប់លើច្រក `8080` មិនមែន `80` ទេ។',
        ],
      },
      keyClues: {
        en: [
          'Whenever `kubectl get endpoints <svc>` shows `<none>`, always compare `spec.selector` vs Pod labels.',
          'Service `port` (80) is what clients call; `targetPort` (8080) is where the container actually listens.',
        ],
        km: [
          'រាល់ពេល `kubectl get endpoints <svc>` បង្ហាញ `<none>` ត្រូវប្រៀបធៀប `spec.selector` ជាមួយ Pod labels ភ្លាម។',
          '`port` (80) គឺជាច្រកដែលអ្នកប្រើហៅចូល ចំណែក `targetPort` (8080) គឺជាច្រកដែល Container បើកស្តាប់ពិតប្រាកដ។',
        ],
      },
      commonPitfalls: {
        en: [
          'Restarting healthy Pods when the routing bug is in the Service YAML.',
          'Confusing Service `port` with container `targetPort`.',
        ],
        km: [
          'ចាប់ផ្តើម Pods ដែលដើរល្អស្រាប់ឡើងវិញ ខណៈកំហុសស្ថិតនៅក្នុងឯកសារ Service YAML។',
          'ច្រឡំរវាង `port` របស់ Service និង `targetPort` របស់ Container។',
        ],
      },
      takeaway: {
        en: 'In Kubernetes, traffic only flows if Service `selector` matches Pod labels AND `targetPort` matches the container listening port.',
        km: 'ក្នុង Kubernetes ចរាចរណ៍អាចឆ្លងបានលុះត្រាតែ Service `selector` ត្រូវនឹង Pod labels ហើយ `targetPort` ត្រូវនឹងច្រករបស់ Container។',
      },
    },
  },
  {
    id: 'devops-linux-disk',
    code: 'DEV-204',
    difficulty: 'intermediate',
    track: {
      en: 'Linux Ops, Systemd & Storage',
      km: 'Linux Ops, Systemd និងទំហំផ្ទុក',
    },
    title: {
      en: 'Production API Crash-Loop & 100% Full Disk',
      km: 'សេវាកម្ម API លើ Linux គាំងបើកវិញដដែលៗ និងពេញថាស 100%',
    },
    architectureSummary:
      'Traffic ---> [Nginx Reverse Proxy] ---> [systemd: api.service] ---> [/var/log/api (100% FULL!)]',
    userSymptom: {
      en: '“Users get 503 errors on production. Someone tried restarting the server, but `api.service` dies after 2 seconds.”',
      km: '«អ្នកប្រើប្រាស់ទទួលបាន Error 503 លើម៉ាស៊ីនមេផលិតកម្ម។ មានគេព្យាយាម Restart server ប៉ុន្តែ `api.service` រលត់វិញក្នុងរយៈពេល ២ វិនាទី។»',
    },
    hint: {
      en: 'Run `df -h` and inspect `journalctl -u api.service` before blindly restarting systemd services.',
      km: 'សូមដំណើរការ `df -h` និងពិនិត្យ `journalctl -u api.service` មុននឹង Restart សេវាកម្ម Systemd។',
    },
    configSnippet: {
      filename: '/etc/systemd/system/api.service',
      code: `[Unit]
Description=NetCal Production API
After=network.target

[Service]
ExecStart=/usr/bin/node /opt/netcal/server.js
Restart=always
StandardOutput=append:/var/log/api/app.log
StandardError=append:/var/log/api/error.log`,
    },
    commands: [
      {
        cmd: 'df -h',
        aliases: ['df -h /var/log'],
        description: {
          en: 'Check disk space usage across mounted filesystems',
          km: 'ពិនិត្យទំហំថាសទំនេរ និងការប្រើប្រាស់លើ Filesystem',
        },
        output: `Filesystem      Size  Used Avail Use% Mounted on
/dev/nvme0n1p1   40G   14G   26G  35% /
/dev/nvme0n1p2   20G   20G    0B 100% /var/log`,
      },
      {
        cmd: 'du -sh /var/log/api/*',
        aliases: ['ls -lh /var/log/api'],
        description: {
          en: 'Find largest files filling up /var/log',
          km: 'ស្វែងរកឯកសារដែលមានទំហំធំបំផុតក្នុង /var/log',
        },
        output: `19.2G   /var/log/api/debug-trace.log
410M    /var/log/api/app.log
12M     /var/log/api/error.log`,
      },
      {
        cmd: 'journalctl -u api.service -n 5 --no-pager',
        aliases: ['systemctl status api.service'],
        description: {
          en: 'Inspect recent systemd failure logs for `api.service`',
          km: 'ពិនិត្យកំណត់ហេតុ Systemd ចុងក្រោយសម្រាប់ `api.service`',
        },
        output: `Dec 18 11:04:12 prod-01 node[4421]: Error: ENOSPC: no space left on device, open '/var/log/api/app.log'
Dec 18 11:04:12 prod-01 systemd[1]: api.service: Main process exited, code=exited, status=1/FAILURE
Dec 18 11:04:14 prod-01 systemd[1]: api.service: Scheduled restart job, restart counter is at 19.`,
      },
    ],
    rootCauseOptions: [
      {
        id: 'rc-disk-full',
        correct: true,
        label: {
          en: '`/var/log` reached 100% capacity (`ENOSPC`) due to an unrotated 19.2G `debug-trace.log`, crashing `api.service` on startup',
          km: 'ភាគថាស `/var/log` ពេញ 100% (`ENOSPC`) ដោយសារឯកសារ `debug-trace.log` 19.2G គ្មានការបង្វិលលុប ធ្វើឱ្យ `api.service` គាំង',
        },
      },
      {
        id: 'rc-node-missing',
        correct: false,
        label: {
          en: 'Node.js binary `/usr/bin/node` was uninstalled',
          km: 'កម្មវិធី `/usr/bin/node` ត្រូវបានលុបចេញពីម៉ាស៊ីន',
        },
      },
      {
        id: 'rc-port-conflict',
        correct: false,
        label: {
          en: 'Nginx and Node.js are fighting over port 443',
          km: 'Nginx និង Node.js ដណ្តើមច្រក 443 គ្នា',
        },
      },
      {
        id: 'rc-ram-full',
        correct: false,
        label: {
          en: 'Root partition `/` is out of inodes',
          km: 'ភាគថាស `/` អស់ Inodes',
        },
      },
    ],
    remediationOptions: [
      {
        id: 'rem-truncate-logrotate',
        correct: true,
        label: {
          en: 'Truncate/archive `debug-trace.log` (`truncate -s 0`), configure `logrotate`, then `systemctl restart api.service`',
          km: 'សម្អាត/បង្ហាប់ `debug-trace.log` (`truncate -s 0`) កំណត់ `logrotate` រួច `systemctl restart api.service`',
        },
      },
      {
        id: 'rem-reboot-only',
        correct: false,
        label: {
          en: 'Reboot the Linux server twice without freeing disk space',
          km: 'ចាប់ផ្តើមម៉ាស៊ីន Linux ឡើងវិញពីរដងដោយមិនបាច់សម្អាតទំហំថាស',
        },
      },
      {
        id: 'rem-chmod-777',
        correct: false,
        label: {
          en: 'Run `chmod 777 /var/log/api`',
          km: 'ដំណើរការ `chmod 777 /var/log/api`',
        },
      },
      {
        id: 'rem-disable-systemd',
        correct: false,
        label: {
          en: 'Disable `Restart=always` so systemd stops trying to start the API',
          km: 'បិទ `Restart=always` ដើម្បីកុំឱ្យ Systemd ព្យាយាមបើក API ទៀត',
        },
      },
    ],
    debrief: {
      checklist: {
        en: [
          'Check Systemd Logs First: `journalctl -u api.service` immediately showed `ENOSPC: no space left on device`.',
          'Locate Full Mount: `df -h` pinpointed `/var/log` at 100% while `/` was only 35%.',
          'Find Culprit & Prevent Recurrence: `du -sh` found 19.2G `debug-trace.log`; add `logrotate` after freeing space.',
        ],
        km: [
          'ពិនិត្យ Systemd Logs មុន៖ `journalctl -u api.service` បង្ហាញភ្លាមថា `ENOSPC: no space left on device`។',
          'រកភាគថាសពេញ៖ `df -h` ចង្អុលទៅ `/var/log` ដែលពេញ 100% ខណៈ `/` ប្រើអស់តែ 35%។',
          'រកឯកសារដើមហេតុ និងការពារពេលក្រោយ៖ `du -sh` ឃើញ `debug-trace.log` 19.2G — ត្រូវបន្ថែម `logrotate` ក្រោយសម្អាតរួច។',
        ],
      },
      keyClues: {
        en: [
          '`ENOSPC` in Node/Linux logs means No Space Left on Device.',
          'Using `truncate -s 0` safely frees space even if a process still holds an open file handle.',
        ],
        km: [
          'កំហុស `ENOSPC` ក្នុង Linux មានន័យថាអស់ទំហំផ្ទុកលើថាស។',
          'ការប្រើ `truncate -s 0` ជួយដោះលែងទំហំថាសភ្លាមៗ បើទោះបី Process នៅកាន់ឯកសារនោះក៏ដោយ។',
        ],
      },
      commonPitfalls: {
        en: [
          'Running `rm` on an open log file without restarting the process (disk stays full until the handle closes!).',
          'Leaving verbose debug logging enabled in production without `logrotate`.',
        ],
        km: [
          'ប្រើ `rm` លុប Log ដែលកំពុងបើកប្រើដោយ Process (ទំហំថាសនៅតែពេញដដែលរហូតទាល់តែ Process បិទ)។',
          'បើក Debug log ចោលក្នុងផលិតកម្មដោយគ្មាន `logrotate`។',
        ],
      },
      takeaway: {
        en: 'Always check `df -h` and `journalctl` when services crash-loop — full log partitions are one of the most common production outages.',
        km: 'ត្រូវពិនិត្យ `df -h` និង `journalctl` ជានិច្ចពេលសេវាកម្មគាំងដដែលៗ — ការពេញទំហំ Log គឺជាមូលហេតុញឹកញាប់បំផុតមួយក្នុងផលិតកម្ម។',
      },
    },
  },
]

function pick(val, lang) {
  if (val && typeof val === 'object' && ('en' in val || 'km' in val)) {
    return val[lang] ?? val.en
  }
  return val
}

export function getDevopsScenarios(lang = 'en') {
  return DEVOPS_SCENARIOS_BILINGUAL.map((s) => ({
    id: s.id,
    code: s.code,
    difficulty: s.difficulty,
    architectureSummary: s.architectureSummary,
    configSnippet: s.configSnippet,
    track: pick(s.track, lang),
    title: pick(s.title, lang),
    userSymptom: pick(s.userSymptom, lang),
    hint: pick(s.hint, lang),
    commands: s.commands.map((c) => ({
      cmd: c.cmd,
      aliases: c.aliases || [],
      description: pick(c.description, lang),
      output: c.output,
    })),
    rootCauseOptions: s.rootCauseOptions.map((opt) => ({
      id: opt.id,
      correct: opt.correct,
      label: pick(opt.label, lang),
    })),
    remediationOptions: s.remediationOptions.map((opt) => ({
      id: opt.id,
      correct: opt.correct,
      label: pick(opt.label, lang),
    })),
    debrief: {
      checklist: pick(s.debrief.checklist, lang),
      keyClues: pick(s.debrief.keyClues, lang),
      commonPitfalls: pick(s.debrief.commonPitfalls, lang),
      takeaway: pick(s.debrief.takeaway, lang),
    },
  }))
}

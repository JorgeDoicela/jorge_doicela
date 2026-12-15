# Despliegue en Servidor, PM2, CI/CD, Nginx y Hooks de Seguridad

Este documento detalla la infraestructura de despliegue completa, la preparación del sistema operativo en **AWS Lightsail (Debian 13)**, la plantilla viva de **Nginx** (`nginx/`), la suite de seguridad pre-commit (**Husky** y `scripts/check-secrets.js`), la orquestación de procesos con **PM2** y el pipeline automatizado de **GitHub Actions** (`.github/workflows/deploy.yml`).

> [!IMPORTANT]
> **Auditoría de Seguridad Aplicada (Sep 2026):** Se detectó que los puertos 3000 y 3001 de Node.js estaban expuestos públicamente (`0.0.0.0`) y que el servidor carecía de firewall y protección anti-fuerza bruta. Se aplicó hardening completo descrito en la **Sección 2.5**.

---

## 1. Seguridad Local y Hooks de Pre-Commit (`.husky/` y `scripts/`)

Para evitar fugas de información confidencial o subidas de código con errores al repositorio, el monorepo implementa un ciclo de validación estricto antes de cada `git commit`:

### 1.1 Hook Pre-Commit (`.husky/pre-commit`)
```bash
pnpm check-secrets && pnpm lint-staged && pnpm typecheck
```
* **`pnpm check-secrets`:** Ejecuta el script de auditoría de seguridad `scripts/check-secrets.js`.
* **`pnpm lint-staged`:** Aplica formateo y reglas de ESLint/Prettier exclusivamente a los archivos preparados (*staged*).
* **`pnpm typecheck`:** Valida la consistencia estricta de tipos en TypeScript (`tsc --noEmit`) en todos los workspaces. Si hay un solo error tipográfico, el commit es abortado.

### 1.2 Auditor de Fugas de Información (`scripts/check-secrets.js`)
Script en Node.js que inspecciona los archivos staged mediante expresiones regulares para bloquear el commit si detecta:
* **Archivos prohibidos:** `.env*`, `.pem`, `.key`, `.crt`, `.pfx`, `.p12`, `id_rsa*` y bases de datos locales `*.sqlite`.
* **Patrones de secretos en código (+):**
  * Bloques `BEGIN PRIVATE KEY` (SSH, RSA, EC, PGP).
  * Llaves de AWS (`AKIA[0-9A-Z]{16}`).
  * Llaves de Google API (`AIza[0-9A-Za-z_-]{35}`).
  * Tokens personales de GitHub (`ghp_*`, `github_pat_*`).
  * Cadenas de conexión con usuario y contraseña (`mongodb://`, `postgres://`, `mysql://`, `redis://`).
  * Tokens de Slack, Stripe, SendGrid y JWT sospechosos.

---

## 2. Preparación del Servidor (Debian 13 en AWS Lightsail)

> [!IMPORTANT]
> Los pasos **2.1 a 2.4** cubren la instalación base. La **Sección 2.5** documenta el hardening de seguridad obligatorio que debe aplicarse en todo servidor nuevo o existente.

### 2.1 Herramientas del Sistema y Compilación C++
El driver de SQLite de alto rendimiento `better-sqlite3` compila extensiones nativas en C++:
```bash
sudo apt update
sudo apt install -y build-essential python3 g++ make rsync nginx curl git
```

### 2.2 Instalación de Node.js v22 LTS, pnpm y PM2
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pnpm pm2
```

### 2.3 Memoria de Intercambio (Swap de 2 GB)
Indispensable para absorber la sobrecarga de instalación de dependencias en el VPS de 1 GB de RAM:
```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

### 2.4 Permisos del Sistema Operativo para Nginx (`www-data`)
Para permitir que Nginx (`www-data`) acceda y sirva los archivos estáticos compilados ubicados en `/home/admin/jorge_doicela/`:
```bash
chmod 755 /home/admin
```

### 2.5 Hardening de Seguridad del Servidor (Obligatorio)

Este bloque documenta las medidas de seguridad perimetral que **deben aplicarse en todo servidor nuevo** o verificarse en servidores existentes mediante auditoría.

#### 2.5.1 Firewall UFW — Política de Mínimo Privilegio

El servidor solo debe aceptar tráfico en los puertos 22, 80 y 443. Todos los demás puertos (incluyendo 3000 y 3001 de Node.js) deben bloquearse perimetralmente:

```bash
sudo apt install -y ufw
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp comment 'SSH'
sudo ufw allow 80/tcp comment 'HTTP → Nginx redirect a HTTPS'
sudo ufw allow 443/tcp comment 'HTTPS → Nginx con mTLS'
sudo ufw enable
sudo ufw status verbose
```

> [!WARNING]
> **Orden crítico:** Añadir la regla del puerto 22 **antes** de activar UFW. Si se activa sin esa regla, la sesión SSH se corta y se pierde el acceso al servidor.

#### 2.5.2 fail2ban — Protección Anti-Fuerza Bruta SSH (nftables)

Bloquea automáticamente IPs que superen 5 intentos fallidos de SSH en 10 minutos (ban inicial de 1 hora con incremento progresivo hasta 24 horas para reincidentes). En Debian 13 es obligatorio instalar `nftables` junto a `fail2ban` para evitar fallos silenciosos con `exit 127: nft: not found`:

```bash
sudo apt install -y fail2ban nftables

sudo tee /etc/fail2ban/jail.local << 'EOF'
[DEFAULT]
banaction = nftables
bantime  = 3600
bantime.increment = true
bantime.maxtime = 86400
findtime = 600
maxretry = 5

[sshd]
enabled  = true
port     = ssh
logpath  = %(sshd_log)s
backend  = systemd
EOF

sudo systemctl enable fail2ban
sudo systemctl start fail2ban

# Banear IPs manualmente si ya hay un ataque activo:
# sudo fail2ban-client set sshd banip <IP_ATACANTE>
```

#### 2.5.3 SSH Hardening — Configuración Drop-in (`/etc/ssh/sshd_config.d/99-hardening.conf`)

En lugar de editar únicamente `/etc/ssh/sshd_config`, se aplica un archivo drop-in validado con `sshd -t`:

```bash
sudo tee /etc/ssh/sshd_config.d/99-hardening.conf << 'EOF'
PermitRootLogin no
PasswordAuthentication no
X11Forwarding no
AllowTcpForwarding no
AllowAgentForwarding no
MaxAuthTries 3
LoginGraceTime 30
DebianBanner no
EOF

# Validar sintaxis y recargar sin cortar sesiones activas
sudo sshd -t && sudo systemctl reload ssh
```

#### 2.5.4 Bind de Node.js a 127.0.0.1 (Defensa en Profundidad)

Aunque UFW bloquea el acceso externo a los puertos 3000 y 3001, la práctica correcta es que Node.js solo escuche en loopback. Esto se configura en **dos lugares**:

**`pm2.config.js` (en la raíz del monorepo):**
```js
// backend-nest
env: { HOST: '127.0.0.1', ... }

// frontend-next
env: { PORT: 3001, HOSTNAME: 'localhost', ... }
```

**`backend/src/main.ts`:**
```ts
const port = process.env.PORT ?? 3000;
const host = process.env.HOST ?? '0.0.0.0'; // En prod: '127.0.0.1'
await app.listen(port, host);
```

> [!IMPORTANT]
> **Aislamiento en Next.js Standalone vs NestJS:**
> * `HOST: '127.0.0.1'` en NestJS sella el socket TCP estrictamente a IPv4 loopback (`127.0.0.1:3000`).
> * En Next.js Standalone, `HOSTNAME: 'localhost'` enlaza el servidor al loopback IPv6 (`[::1]:3001`), sellando el puerto contra cualquier acceso externo. A nivel interno, Next.js normaliza cualquier dirección loopback a `'localhost'` mediante `REGEX_LOCALHOST_HOSTNAME` en `NextURL`. Al coincidir el hostname del proceso con el normalizado en el middleware (`localhost`), Next.js resuelve los rewrites multi-dominio como rutas locales internas (200 OK) sin disparar proxies externos erróneos.
> * Nginx se conecta a Next.js mediante `proxy_pass http://[::1]:3001;` y al backend mediante `http://127.0.0.1:3000`.

**Verificación post-aplicación:**
```bash
# Resultado esperado: 127.0.0.1:3000 (NestJS IPv4 loopback) y [::1]:3001 (Next.js IPv6 loopback)
ss -tlnp | grep -E "3001|3000"
```

#### 2.5.5 Persistencia de PM2 ante Reinicios del VPS

```bash
pm2 save
```

#### 2.5.6 Endurecimiento del Sistema Operativo, Permisos, Nginx y Docker (Persistente fuera de CI/CD)

Los siguientes artefactos residen a nivel de sistema en el VPS y **sobreviven a los despliegues de GitHub Actions**:

* **Permisos sellados (reforzados también por CI/CD en cada despliegue):**
  * `0600`: `backend/.env`, `frontend/web/.env`, `/home/admin/.pm2/dump.pm2*`, `/etc/ssl/private/private.key`.
  * `0700`: `backend/`, `backend/data/`, `/home/admin/.pm2`, `/home/admin/.pm2/logs`.
  * `/etc/systemd/system/pm2-admin.service`: endurecido con `UMask=0077`, `LimitCORE=0` y `PATH` limpio.
* **Kernel, límites, red y logs:**
  * `/etc/sysctl.d/99-hardening.conf`: `ens5.rp_filter = 1`, `default.send_redirects = 0`, `tcp_rfc1337 = 1`, `kptr_restrict = 1`, `yama.ptrace_scope = 1`, `vm.swappiness = 10`.
  * `/etc/security/limits.d/99-hardening.conf`: `* hard core 0`.
  * `/etc/systemd/resolved.conf.d/99-disable-llmnr.conf`: LLMNR/mDNS desactivados (puerto `5355` cerrado).
  * `/etc/systemd/journald.conf.d/99-size.conf`: límite de `journald` a `100M`.
  * `/etc/logrotate.d/pm2-admin`: rotación de logs de PM2 gestionada por `logrotate` (0 MB RAM).
* **Docker sandbox:**
  * `/etc/docker/daemon.json`: rotación de logs `10m` x `3`.
  * `docker-sandbox-cleanup.timer`: limpieza cada 15 minutos de contenedores `sandbox_*` huérfanos (> 10 min).
* **Nginx auxiliar:**
  * `/etc/nginx/snippets/security-headers.conf`: cabeceras de seguridad (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Cross-Origin-Opener-Policy`, `Strict-Transport-Security`) incluidas en `server` y `location /`.
  * `/etc/nginx/conf.d/99-hardening.conf`: `client_max_body_size 2m`, timeouts anti-Slowloris (`10s`/`15s`) y `ssl_session_tickets off`.
  * `/etc/nginx/sites-available/default`: catch-all en puerto `80` devolviendo `444` para bloquear accesos directos por IP o `Host` desconocido.
* **Actualizaciones desatendidas:**
  * `/etc/apt/apt.conf.d/51unattended-upgrades-hardening` (reinicio automático a las `09:00 UTC` / `04:00` Ecuador si un parche lo requiere y limpieza de kernels antiguos) y `/etc/needrestart/conf.d/99-auto.conf` (`$nrconf{restart} = 'a';`).

#### 2.5.7 Checklist de Verificación Completa

```bash
# Puertos expuestos (solo deben aparecer 22, 80, 443 en 0.0.0.0)
ss -tlnp

# Firewall activo
sudo ufw status verbose

# fail2ban activo
sudo systemctl status fail2ban
sudo fail2ban-client status sshd

# SSH — root deshabilitado, solo clave pública
sudo sshd -T | grep -E "permitrootlogin|passwordauthentication|pubkeyauthentication"

# Intentos de ataque recientes
sudo journalctl -u ssh --since "24 hours ago" | grep "Failed\|Invalid" | tail -20
```

---

## 3. Plantilla Viva de Nginx (`nginx/jorgedoicela.com.conf`)

La configuración del servidor web está versionada directamente en el repositorio bajo `nginx/jorgedoicela.com.conf`. El pipeline de CI/CD se encarga de sincronizarla automáticamente con el servidor en cada despliegue.

```nginx
# Extracción de IP real del cliente detrás del proxy Cloudflare mTLS
map $http_cf_connecting_ip $real_client_ip {
    default                 $http_cf_connecting_ip;
    ""                      $binary_remote_addr;
}

# Zonas de Rate Limiting en memoria compartida
limit_req_zone $real_client_ip zone=api_limit_zone:10m rate=15r/s;
limit_req_zone $real_client_ip zone=web_limit_zone:10m rate=35r/s;
limit_req_status 429;

# Mapa de archivos llms.txt especializados por subdominio
map $host $llms_file {
    default                 /home/admin/jorge_doicela/frontend/web/public/landing/llms.txt;
    ~*portfolio\.           /home/admin/jorge_doicela/frontend/web/public/portfolio/llms.txt;
    ~*doiceladev\.          /home/admin/jorge_doicela/frontend/web/public/doiceladev/llms.txt;
    ~*kartex\.              /home/admin/jorge_doicela/frontend/web/public/kartex/llms.txt;
}

# Mapa de manifiestos PWA independientes por subdominio
map $host $manifest_file {
    default                 /home/admin/jorge_doicela/frontend/web/public/landing/manifest.json;
    ~*portfolio\.           /home/admin/jorge_doicela/frontend/web/public/portfolio/manifest.json;
    ~*doiceladev\.          /home/admin/jorge_doicela/frontend/web/public/doiceladev/manifest.json;
    ~*kartex\.              /home/admin/jorge_doicela/frontend/web/public/kartex/manifest.json;
}

# Mapa de favicons e iconos independientes por subdominio
map $host $favicon_file {
    default                 /home/admin/jorge_doicela/frontend/web/public/landing/logo/logo_fondo_circular_color_.png;
    ~*portfolio\.           /home/admin/jorge_doicela/frontend/web/public/portfolio/logo/logo_fondo_circular_color_.png;
    ~*doiceladev\.          /home/admin/jorge_doicela/frontend/web/public/doiceladev/logo/logo_fondo_circular_color_.png;
    ~*kartex\.              /home/admin/jorge_doicela/frontend/web/public/kartex/logo/logo_fondo_circular_color_.png;
}

# Redirección HTTP -> HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name jorgedoicela.com *.jorgedoicela.com;
    return 301 https://$host$request_uri;
}

# Servidor HTTPS con Certificados de Cloudflare y mTLS
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;
    server_name jorgedoicela.com *.jorgedoicela.com;

    ssl_certificate /etc/ssl/certs/origin.pem;
    ssl_certificate_key /etc/ssl/private/private.key;

    ssl_client_certificate /etc/ssl/certs/cloudflare.crt;
    ssl_verify_client on;

    error_page 496 =444 @cerrar_conexion;
    location @cerrar_conexion { return 444; }

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers on;
    server_tokens off;
    include snippets/security-headers.conf;

    gzip on;
    gzip_comp_level 6;
    gzip_min_length 256;
    gzip_proxied any;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml image/svg+xml;

    # Upstreams locales con pooling de conexiones persistentes (Keepalive para 1 GB RAM)
    upstream nextjs_upstream {
        server [::1]:3001;
        keepalive 32;
    }

    upstream nestjs_upstream {
        server 127.0.0.1:3000;
        keepalive 32;
    }

    # 1. Chat de IA de la Landing (Route Handler Next.js en Puerto 3001)
    # Debe preceder a /api/ para evitar que sea enrutado por error al backend NestJS (Puerto 3000)
    location /api/chat {
        limit_req zone=api_limit_zone burst=15 nodelay;
        proxy_pass http://nextjs_upstream;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header CF-Connecting-IP $http_cf_connecting_ip;

        # Streaming en tiempo real sin almacenamiento en búfer para IA (Server-Sent Events / Chunks)
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 120s;
    }

    # 2. API REST Backend NestJS (Puerto 3000) - Namespace canónico universal /api/
    location /api/ {
        limit_req zone=api_limit_zone burst=25 nodelay;
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header CF-Connecting-IP $http_cf_connecting_ip;
    }

    # 2. WebSockets de la Terminal SSH (Socket.io)
    location /socket.io/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header CF-Connecting-IP $http_cf_connecting_ip;
    }

    # 3. Next.js Static Assets servidos directamente por Nginx
    location ^~ /_next/static/ {
        alias /home/admin/jorge_doicela/frontend/web/.next/static/;
        expires 365d;
        access_log off;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # 4. Logos y Assets Públicos de los 4 Proyectos
    location ^~ /landing/ {
        alias /home/admin/jorge_doicela/frontend/web/public/landing/;
        expires 30d;
        access_log off;
        add_header Cache-Control "public, max-age=2592000, immutable";
    }

    location ^~ /kartex/logo/ {
        alias /home/admin/jorge_doicela/frontend/web/public/kartex/logo/;
        expires 30d;
        access_log off;
        add_header Cache-Control "public, max-age=2592000, immutable";
    }

    location ^~ /doiceladev/logo/ {
        alias /home/admin/jorge_doicela/frontend/web/public/doiceladev/logo/;
        expires 30d;
        access_log off;
        add_header Cache-Control "public, max-age=2592000, immutable";
    }

    location ^~ /portfolio/logo/ {
        alias /home/admin/jorge_doicela/frontend/web/public/portfolio/logo/;
        expires 30d;
        access_log off;
        add_header Cache-Control "public, max-age=2592000, immutable";
    }

    location = /manifest.json {
        alias $manifest_file;
        expires 1d;
        access_log off;
        add_header Cache-Control "public, max-age=86400, stale-while-revalidate=604800";
    }

    location = /llms.txt {
        alias $llms_file;
        charset utf-8;
        default_type "text/plain; charset=utf-8";
        expires 7d;
        access_log off;
        add_header Cache-Control "public, max-age=604800, stale-while-revalidate=86400";
    }

    location = /favicon.ico {
        alias $favicon_file;
        expires 30d;
        access_log off;
    }

    # 5. Next.js Frontend Standalone (Puerto [::1]:3001)
    location / {
        limit_req zone=web_limit_zone burst=50 nodelay;
        proxy_pass http://nextjs_upstream;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header CF-Connecting-IP $http_cf_connecting_ip;

        # Re-incluir cabeceras de seguridad (en Nginx add_header en location anula las de server)
        include snippets/security-headers.conf;
        # Evita duplicar cabeceras de Next.js y fuerza no-store tras despliegues
        proxy_hide_header Cache-Control;
        proxy_hide_header X-Content-Type-Options;
        proxy_hide_header X-Frame-Options;
        add_header Cache-Control "no-cache, no-store, must-revalidate" always;
        add_header Pragma "no-cache" always;
    }
}
```

---

## 4. Orquestación de Procesos con PM2 (`pm2.config.js`)

Controla el ciclo de vida, resolución determinista de rutas absolutas (`path.resolve`), inyección segura de variables de entorno mediante `loadEnvFile()` con precedencia inmutable (donde `NODE_ENV: 'production'` y puertos/hosts locales siempre sobrescriben los valores de desarrollo que puedan residir en los archivos `.env`) y los límites de memoria de los procesos unificados en el VPS:
* **`backend-nest`:** Inicia `./dist/main.js` desde `backend/` (puerto `3000`, `HOST: '127.0.0.1'`). En producción, Pino opera con streaming JSON estándar de alto rendimiento (`transport: undefined`), activando `pino-pretty` únicamente si `NODE_ENV === 'development'`. Límite de reinicio: `200 MB`.
* **`frontend-next`:** Inicia `./server.js` en modo Next.js Standalone desde `frontend/web/.next/standalone/frontend/web` (puerto `3001`, `HOSTNAME: 'localhost'`). Inyecta variables del servidor (como `GROQ_API_KEY`) desde `frontend/web/.env`. Límite de reinicio: `200 MB`. Consumo real promedio: **~90 MB**.

```bash
# Comandos de gestión PM2:
pm2 list
pm2 restart pm2.config.js --update-env
pm2 logs --lines 100
pm2 save
```

---

## 5. Pipeline CI/CD Automatizado (`.github/workflows/deploy.yml`)

El pipeline se dispara automáticamente ante cada `git push` a la rama `main` y realiza todo el trabajo pesado en los servidores de GitHub para no consumir CPU ni RAM del VPS de 1 GB:

```mermaid
graph TD
    A[Push a main] --> B[GitHub Runner: Checkout & Node 22]
    B --> C[pnpm install --frozen-lockfile]
    B --> D[pnpm run typecheck]
    D --> E[pnpm run build: NestJS dist + Next.js Standalone]
    E --> F[Preparar bundle estático: copiar public y static a standalone]
    E --> F2[Compilar y empaquetar portfolio-sandbox.tar.gz en el runner]
    F --> G[rsync bundle completo y sandbox comprimido vía SSH a Lightsail]
    F2 --> G
    G --> H[SSH Script con set -e en Servidor]
    H --> I[CI=true pnpm install --prod --force en backend]
    H --> I3[mkdir -p backend/data]
    I3 --> J[Siembra atómica en backend/data/*.sqlite.tmp]
    J --> J2[mv -f *.tmp *.sqlite: Reemplazo atómico instantáneo]
    H --> K[Garantizar estructura de recursos estáticos en standalone]
    H --> L[Actualizar Nginx desde nginx/jorgedoicela.com.conf]
    H --> L2[docker load portfolio-sandbox.tar.gz y purga de capas viejas]
    L2 --> M[pm2 restart pm2.config.js con zero-downtime]
    L --> M
    M --> N[Healthcheck activo con curl en :3000 y :3001]
    N --> O[Purga automática de caché en Cloudflare API]
```

### 5.1 Fases del Pipeline:
1. **Instalación y Caché:** Instala con pnpm utilizando la caché de la tienda local (`~/.local/share/pnpm/store`).
2. **Validación y Compilación:** Ejecuta `pnpm run typecheck` y `pnpm run build` en el runner de GitHub.
3. **Empaquetado de Assets Standalone y Sandbox Docker:** Copia `public/` y `.next/static/` a `standalone/`, compila la imagen `portfolio-sandbox:latest` directamente en el runner de GitHub Actions (aprovechando sus 7 GB de RAM) y la exporta comprimida como `portfolio-sandbox.tar.gz` (~15 MB).
4. **Transferencia Segura (`easingthemes/ssh-deploy`):** Sincroniza los archivos compilados y el contenedor empaquetado vía rsync excluyendo `.git`, `node_modules` y bases de datos `*.sqlite`.
5. **Post-Despliegue en el Servidor (`appleboy/ssh-action`):**
   * **Instalación no interactiva sin caída:** Ejecuta `CI=true pnpm --filter backend install --prod --frozen-lockfile --ignore-scripts --force` con los procesos vivos de PM2 para evitar downtime durante la descarga.
   * **Siembra Atómica en `.tmp`:** Ejecuta `seed-corpus.js`, `seed-doiceladev.js` y `seed-portfolio.js` apuntando a archivos temporales (`*.sqlite.tmp`). Si alguno de los seeders falla (por ejemplo por sintaxis en JSON o error en TypeORM), la base de datos anterior no es tocada y el despliegue aborta con `set -e`.
   * **Reemplazo Instantáneo con `mv`:** Únicamente tras confirmar éxito en los 3 seeders, los archivos `.sqlite.tmp` reemplazan atómicamente a los definitivos en disco.
   * Verifica la integridad de los recursos estáticos en `standalone/`.
   * **Carga Instantánea del Sandbox:** Si existe `portfolio-sandbox.tar.gz`, lo importa mediante `docker load`, elimina el archivo `.tar.gz` y purga imágenes huérfanas con `docker image prune -f` de forma desatendida. Zero consumo de compilación en el VPS.
   * **Permisos del Docker Socket:** Asegura que el usuario `admin` pertenezca al grupo `docker` y ajusta permisos a `0660 /var/run/docker.sock`.
   * Si existe `nginx/jorgedoicela.com.conf`, lo copia a `/etc/nginx/sites-available/` y recarga Nginx sin caída (`sudo nginx -t && sudo systemctl reload nginx`).
   * Reinicia los procesos con `pm2 restart pm2.config.js --update-env` y guarda estado con `pm2 save`.
   * **Sellado de Permisos Post-Despliegue:** Reaplica `chmod 700` sobre `backend`, `backend/data`, `~/.pm2` y `~/.pm2/logs`, y `chmod 600` sobre `backend/.env`, `frontend/web/.env` y `~/.pm2/dump.pm2*` para garantizar que ningún despliegue reabra permisos de secretos o SQLite.
   * **Healthcheck Activo Automatizado:** Verifica activamente que `http://127.0.0.1:3000/api/doiceladev/portal?lang=es` y `http://[::1]:3001` respondan con código `200 OK` en menos de 15 segundos. Si algún servicio no responde o entra en crash loop, el pipeline de GitHub Actions se detiene y marca fallo en rojo.

### 5.2 Secretos de GitHub Requeridos:
* `SSH_PRIVATE_KEY`: Llave privada SSH para autenticarse en AWS Lightsail.
* `REMOTE_HOST`: IP estática del VPS.
* `REMOTE_USER`: Usuario del sistema operativo (ej. `admin` o `debian`).
* `TARGET_DIR`: Ruta absoluta en el servidor (ej. `/var/www/jorgedoicela`).

---

## 6. Documentación de Incidentes y Post-Mortems

* **Auditoría de Hardening Perimetral (Sep 2026):** [`02_auditoria_seguridad_sep2026.md`](./02_auditoria_seguridad_sep2026.md)
* **Incidente de Subdominios y Proxies Loopback en Next.js:** [`03_resolucion_incidente_subdominios_nextjs_loopback.md`](./03_resolucion_incidente_subdominios_nextjs_loopback.md)
* **Incidente de Dependencias en Producción (nodemailer) y Hardening del Pipeline CI/CD (Nov 2026):** [`04_resolucion_incidente_dependencias_produccion_y_hardening_cicd.md`](./04_resolucion_incidente_dependencias_produccion_y_hardening_cicd.md)


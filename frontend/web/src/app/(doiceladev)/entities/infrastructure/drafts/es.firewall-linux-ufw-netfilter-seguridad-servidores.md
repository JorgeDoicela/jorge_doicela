> [!IMPORTANT]
> **Resumen Ejecutivo:**  
> Un firewall en Linux no es un software antivirus tradicional de espacio de usuario, sino un conjunto de directivas inyectadas directamente en el espacio de kernel a través de Netfilter. Esta arquitectura permite descartar paquetes maliciosos a una velocidad de **0 ms de CPU**, impidiendo que el tráfico ilegítimo despierte a los procesos de las aplicaciones. La implementación de una política de mínimo privilegio (Default Deny), mitigación dinámica con fail2ban, aislamiento de contenedores Docker y endurecimiento del kernel con sysctl reduce la superficie de ataque perimetral en más de un **99.9%** ante escaneos automatizados en internet.

---

## Modelo Conceptual: Anatomía del Perímetro de Red

Para comprender la seguridad de redes de forma clara y visual, el funcionamiento de un servidor Linux equivale a la siguiente arquitectura física perimetral:

```mermaid
flowchart LR
    subgraph Exterior ["Internet Público"]
        Visitor["Visitante / Paquete de Red"]
    end

    subgraph Perimetro ["Perímetro Externo (Netfilter en Kernel)"]
        Guardia["Guardia de Seguridad Principal\n(Netfilter Hooks)"]
        ListaAcceso["Reglamento de Entrada\n(Reglas UFW)"]
    end

    subgraph Interior ["Espacio Interior (User Space)"]
        Oficina80["Oficina 80/443 (Recepción Web / Nginx)"]
        Oficina22["Oficina 22 (Despacho del Administrador / SSH)"]
        Oficina5432["Oficina 5432 (Bóveda / Base de Datos PostgreSQL)"]
    end

    Visitor --> Guardia
    Guardia -. Consulta .-> ListaAcceso
    Guardia -- "Permitido (ACCEPT)" --> Oficina80
    Guardia -- "IP Autorizada (ACCEPT)" --> Oficina22
    Guardia -- "No Autorizado (DROP)" --> Callejón["Expulsado sin Explicación (DROP Silencioso)"]
    Guardia -- "Acceso Externo Bloqueado" --x Oficina5432
```

* **Puertos:** Puertas numeradas del edificio (puerto 80 para visitantes web, puerto 22 para administración SSH, puerto 5432 para base de datos).
* **Sockets:** Canales de comunicación activos dentro de cada oficina esperando solicitudes en la puerta correspondiente.
* **Netfilter:** Es el guardia de seguridad apostado en la reja perimetral exterior en espacio de kernel. Inspecciona a cada visitante antes de que siquiera ponga un pie en el vestíbulo.
* **UFW:** Es el panel de control simplificado que utiliza el administrador para darle órdenes directas al guardia sin tener que escribir instrucciones complejas en lenguaje de bajo nivel.
* **DROP vs REJECT:** Si el guardia aplica DROP, simplemente ignora al intruso y lo deja esperando en silencio sin confirmar si hay alguien dentro. Si aplica REJECT, le responde formalmente "no puedes pasar", revelando que la oficina existe.

---

## Glosario Esencial de Redes y Seguridad

| Término | Definición Técnica Sencilla |
|---|---|
| Socket | Punto final de comunicación bidireccional entre dos programas en la red, compuesto por una tupla (IP de Origen, Puerto de Origen, IP de Destino, Puerto de Destino, Protocolo). |
| Bind Address | La dirección IP local específica a la que una aplicación se ata para escuchar conexiones (ej. `127.0.0.1` solo escucha al propio servidor, `0.0.0.0` escucha en todas las interfaces). |
| Firewall con Estado | Capacidad del firewall (*Stateful Packet Inspection*) de recordar el estado de las conexiones activas para permitir automáticamente las respuestas legítimas sin abrir puertos adicionales. |
| Conntrack | Módulo del kernel de Linux (*Connection Tracking*) encargado de registrar la tabla en memoria con todas las sesiones de red activas en el sistema. |
| SYN Flood | Ataque de denegación de servicio (DoS) donde un atacante envía miles de peticiones de conexión incompletas para saturar la memoria del servidor. |

---

## 1. Fundamentos: ¿Cómo opera un Firewall en el Kernel de Linux?

El filtrado de tráfico en Linux opera a nivel del kernel mediante Netfilter, un framework modular que intercepta paquetes de red en cinco puntos clave de la pila TCP/IP del sistema operativo:

```mermaid
flowchart TD
    subgraph NIC ["Interfaz de Red Física (eth0 / enp3s0)"]
        PacketIn["Paquete de Red Entrante"]
    end

    subgraph Kernel ["Espacio de Kernel (Netfilter Hooks)"]
        PREROUTING["PREROUTING (DNAT / Conntrack)"]
        ROUTING_DECISION{"¿Destino Local?"}
        INPUT["INPUT (Filtrado de Entrada UFW)"]
        FORWARD["FORWARD (Tráfico Reenviado / Docker)"]
        OUTPUT["OUTPUT (Filtrado de Salida)"]
        POSTROUTING["POSTROUTING (SNAT / Masquerade)"]
    end

    subgraph UserSpace ["Espacio de Usuario (User Space)"]
        SocketApp["Proceso / Socket de Aplicación\n(Nginx :443 / Node.js :3000)"]
    end

    PacketIn --> PREROUTING
    PREROUTING --> ROUTING_DECISION
    ROUTING_DECISION -- "Sí (Para este Servidor)" --> INPUT
    ROUTING_DECISION -- "No (Para otra red/contenedor)" --> FORWARD
    FORWARD --> POSTROUTING
    INPUT -- "Regla ACCEPT" --> SocketApp
    INPUT -- "Regla DROP / REJECT" --> Blackhole["Paquete Descartado (0 ms CPU)"]
    SocketApp --> OUTPUT
    OUTPUT --> POSTROUTING
    POSTROUTING --> NetOut["Paquete Saliente a la Red"]
```

### La Cadena de Abstracciones en Linux

1. **Netfilter (Kernel Space):** Subsistema en tiempo real que ejecuta las decisiones de filtrado (ACCEPT, DROP, REJECT) a nivel de microsegundos.
2. **nftables / iptables (CLI de Bajo Nivel):** En distribuciones modernas (Debian 12/13, Ubuntu 22.04/24.04), `iptables` opera como un enlace de compatibilidad (`iptables-nft`) que traduce directivas hacia el motor moderno de nftables.
3. **UFW (Uncomplicated Firewall):** Capa de abstracción declarativa diseñada por Canonical para simplificar la gestión de reglas sin requerir sintaxis compleja de tablas de bajo nivel.

```bash
# Terminal / Salida
# Verificar si el sistema opera con el backend moderno nftables
sudo update-alternatives --display iptables
```

> [!NOTE]
> Cuando un paquete no deseado es interceptado y descartado con la directiva DROP en la cadena INPUT, el kernel lo elimina inmediatamente en memoria. La aplicación en espacio de usuario (Node.js, PostgreSQL, Nginx) nunca llega a recibir la interrupción de hardware, ahorrando ciclos de CPU y memoria RAM.

---

## 2. Diagnóstico Inicial: Inspección de Sockets y Puertos Abiertos

Antes de aplicar cualquier regla de firewall, es indispensable diagnosticar exactamente qué procesos y sockets están escuchando en el sistema operativo.

### Inspección Rápida de Sockets con `ss`

```bash
# Terminal / Salida
sudo ss -tlnp
```

La opción `-tlnp` desglosa:
* `-t`: Protocolo TCP.
* `-l`: Sockets en estado de escucha (LISTEN).
* `-n`: Muestra números de puerto en lugar de nombres de servicio.
* `-p`: Identificador de proceso (PID) y nombre del programa.

```text
State    Recv-Q   Send-Q     Local Address:Port      Peer Address:Port   Process
LISTEN   0        511              0.0.0.0:80             0.0.0.0:*       users:(("nginx",pid=1240,fd=6))
LISTEN   0        128              0.0.0.0:22             0.0.0.0:*       users:(("sshd",pid=890,fd=3))
LISTEN   0        511            127.0.0.1:3000           0.0.0.0:*       users:(("node",pid=3412,fd=19))
LISTEN   0        128            127.0.0.1:5432           0.0.0.0:*       users:(("postgres",pid=1520,fd=7))
```

### Anatomía de las Direcciones de Enlace (*Bind Addresses*)

| Dirección Local | Significado | Riesgo sin Firewall |
|---|---|---|
| 0.0.0.0 / [::] | El servicio escucha en todas las interfaces de red (pública, privada y *loopback*). | **Crítico:** Cualquier host de internet puede alcanzar el puerto si el firewall del kernel no lo bloquea. |
| 127.0.0.1 / [::1] | El servicio escucha estrictamente en la interfaz *loopback* interna. | **Bajo:** Solo procesos locales dentro del mismo servidor pueden comunicarse con el socket. |
| 192.168.1.50 | El servicio escucha exclusivamente en la interfaz de la red de área local (LAN). | **Medio:** Accesible solo por dispositivos conectados al mismo segmento de red local via CIDR. |

---

## 3. Procedimiento Anti-Bloqueo Remoto (Prevención de SSH Lockout)

El error más costoso al configurar un firewall en un servidor remoto (VPS en AWS Lightsail, DigitalOcean o servidor dedicado) es activar el servicio antes de haber declarado la regla que autoriza el tráfico SSH.

> [!CAUTION]
> **Orden de Operaciones Inviolable:**  
> Jamás ejecutes `sudo ufw enable` sin haber ejecutado previamente `sudo ufw allow ssh` (o tu puerto SSH específico). Si el cortafuegos se activa bajo la política por defecto Default Deny, la sesión SSH activa terminará de inmediato y perderás el acceso administrativo al servidor.

### Salvaguarda de Emergencia con Temporizador (Recomendada para Producción)

Si estás configurando un servidor remoto crítico y deseas una red de seguridad contra desconexiones accidentales, programa un temporizador transitorio con `systemd-run` (corre bajo PID 1, por lo que se ejecuta incluso si se corta la sesión SSH):

```bash
# Desactiva UFW automáticamente después de 5 minutos si no cancelas el temporizador
sudo systemd-run --unit=ufw-safety-rollback --on-active=5m "$(command -v ufw)" disable
```

Si tus pruebas de conexión SSH en una terminal paralela son exitosas, cancela el temporizador y verifica que ya no quede programado:

```bash
sudo systemctl stop ufw-safety-rollback.timer
systemctl list-timers 'ufw-safety-rollback*'
```

---

## 4. Configuración Base: Mínimo Privilegio y Soporte Dual-Stack IPv6

Un cortafuegos profesional debe operar bajo la filosofía de lista blanca y arquitectura Zero Trust: bloquear todo por defecto y abrir únicamente lo estrictamente necesario.

### Paso 1: Garantizar la Protección Dual-Stack IPv6

Muchos administradores configuran UFW creyendo que sus reglas protegen todo el servidor, sin notar que el soporte IPv6 está desactivado y dejando los servicios expuestos a través de direcciones IPv6 públicas.

Verifica la configuración en `/etc/default/ufw`:

```bash
# /etc/default/ufw
# Asegurar que el soporte IPv6 esté activado en 'yes'
IPV6=yes
```

### Paso 2: Declarar las Políticas por Defecto

```bash
# 1. Instalar UFW en Debian / Ubuntu
sudo apt update && sudo apt install -y ufw

# 2. Política por defecto: Rechazar todo el tráfico entrante
sudo ufw default deny incoming

# 3. Política por defecto: Permitir el tráfico saliente (descargas, paquetes, repositorios)
sudo ufw default allow outgoing

# 4. Política por defecto: Denegar el reenvío de tráfico entre interfaces
sudo ufw default deny routed

# 5. REGLA OBLIGATORIA PREVIA: Permitir SSH (Puerto 22 TCP)
sudo ufw allow 22/tcp comment 'Acceso administrativo SSH'

# 6. Activar el Firewall
sudo ufw enable
```

```text
# Terminal / Salida
Command may disrupt existing ssh connections. Proceed with operation (y|n)? y
Firewall is active and enabled on system startup
```

---

## 5. Gestión de Perfiles de Aplicación en UFW (`ufw app`)

En lugar de recordar números de puertos individuales, UFW permite utilizar perfiles de aplicaciones declarados en `/etc/ufw/applications.d/`:

```bash
# Listar perfiles disponibles en el sistema
sudo ufw app list

# Inspeccionar los detalles y puertos de un perfil específico
sudo ufw app info 'Nginx Full'
```

### Creación de un Perfil Personalizado para Servicios Propios

Puedes crear un perfil declarativo para tus propios microservicios o aplicaciones NestJS:

```ini
# /etc/ufw/applications.d/jorgedoicela-backend
[JorgeDoicelaBackend]
title=Jorge Doicela Backend API Monolith
description=Node.js NestJS API service on internal port 3000
ports=3000/tcp
```

```bash
# Actualizar los perfiles en UFW
sudo ufw app update JorgeDoicelaBackend

# Permitir el perfil fácilmente
sudo ufw allow 'JorgeDoicelaBackend'
```

---

## 6. Declaración de Reglas Granulares por Entorno

### 6.1 Servidores Web Públicos (Producción Cloud)

```bash
# Permitir tráfico HTTP estándar (puerto 80) para renovación Let's Encrypt
sudo ufw allow 80/tcp comment 'HTTP Nginx'

# Permitir tráfico HTTPS cifrado (puerto 443)
sudo ufw allow 443/tcp comment 'HTTPS Nginx con TLS'
```

### 6.2 Apertura de Rangos de Puertos

Si despliegas servicios como streaming WebRTC o proxies dinámicos:

```bash
# Permitir un rango de puertos UDP para media streaming
sudo ufw allow 10000:10100/udp comment 'Rango WebRTC Media'
```

### 6.3 Servidores en Red Local (Home Server / Laboratorio On-Premises)

Restringe el acceso administrativo a una subred interna o dirección IP estática:

```bash
# Permitir SSH solo desde equipos dentro de la subred local 192.168.1.0/24
sudo ufw allow from 192.168.1.0/24 to any port 22 proto tcp comment 'SSH LAN local'

# Permitir acceso administrativo desde una IP estática de confianza
sudo ufw allow from 192.168.1.15 to any port 22 proto tcp comment 'SSH Laptop Administrador'
```

### 6.4 Limitación de Tasa Nativa de UFW (*Rate Limiting*)

Mitiga ataques automatizados de fuerza bruta en SSH sin necesidad de herramientas externas:

```bash
# Bloquea temporalmente IPs que intenten 6 o más conexiones en una ventana de 30 segundos
sudo ufw limit 22/tcp comment 'Rate limit SSH anti-bruteforce'
```

---

## 7. Resolución Arquitectónica del Conflicto de Reglas: Docker y UFW

> [!WARNING]
> **Comportamiento de Docker sobre iptables:**  
> Por defecto, el proceso de Docker (`dockerd`) manipula directamente las cadenas de iptables en la tabla nat y en la cadena de reenvío FORWARD. Si ejecutas un contenedor con `-p 8080:8080`, Docker inserta una regla en Netfilter que realiza un *bypass* sobre las directivas de UFW, exponiendo el puerto al tráfico público incluso con la política Default Deny activa.

```mermaid
flowchart TD
    Packet["Paquete Entrante a :8080"] --> Netfilter["Netfilter Kernel"]
    Netfilter --> NatDecision{"¿Existe regla en cadena DOCKER?"}
    NatDecision -- "Sí (Docker bypass)" --> Container["Contenedor Docker (Expuesto a Internet)"]
    NatDecision -- "No (Tráfico normal)" --> UFW["Cadena INPUT de UFW (Reglas evaluadas)"]
    UFW --> Drop["Bloqueado por Default Deny"]
```

### Los 2 Enfoques Profesionales de Solución:

#### Enfoque 1 (Recomendado y Seguro): Enlazar siempre a Loopback (`127.0.0.1`)
En tus archivos `docker-compose.yml`, nunca expongas puertos en `0.0.0.0`. Enlaza siempre a localhost y deja que Nginx maneje la exposición pública:

```yaml
# docker-compose.yml
services:
  database:
    image: postgres:18-alpine
    ports:
      # SEGURO: Solo accesible dentro del servidor por procesos locales
      - "127.0.0.1:5432:5432"
      # INSEGURO (EVITAR): Expondría la base de datos a todo internet
      # - "5432:5432"
```

#### Enfoque 2 (Control Nativo en Netfilter): Cadena `DOCKER-USER`
Netfilter reserva la cadena `DOCKER-USER` para que las reglas del administrador se evalúen antes del enrutamiento de Docker. Como esta cadena corre en `filter/FORWARD` después del DNAT de Docker, `--dport` ya corresponde al puerto interno del contenedor (por ejemplo `80`) y no al puerto publicado en el host (`8080`). Para filtrar por el puerto publicado del host utiliza `-m conntrack --ctorigdstport`:

```bash
# Detectar automáticamente la interfaz principal saliente (ej. ens18, enp0s3, eth0)
IFACE="$(ip route get 1.1.1.1 | awk '{for (i=1; i<=NF; i++) if ($i=="dev") {print $(i+1); exit}}')"

# Bloquear acceso externo al puerto publicado 8080, autorizando solo la subred LAN
sudo iptables -I DOCKER-USER -i "${IFACE}" ! -s 192.168.1.0/24 -p tcp -m conntrack --ctorigdstport 8080 -j DROP
```

> **Persistencia:** Una regla inyectada manualmente con `iptables` es volátil y se pierde al reiniciar el servidor o el servicio `docker`. Para entornos de producción, intégrala en `/etc/ufw/after.rules` o gestiónala mediante `netfilter-persistent`.

---

## 8. Hardening Avanzado: Reglas del Kernel, fail2ban y sysctl

El firewall estático se complementa con reglas de bajo nivel en `/etc/ufw/before.rules` y `/etc/ufw/before6.rules`, herramientas de detección reactiva y optimización de memoria de red a nivel de kernel.

### 8.1 Filtrado de Escaneos Stealth en `before.rules` y `before6.rules`

UFW ya descarta paquetes `--ctstate INVALID` por defecto en ambos archivos. Inserta las siguientes reglas anti-scan dentro de la tabla `*filter`, justo después de la regla `INVALID` existente, tanto en IPv4 (`/etc/ufw/before.rules`) como en IPv6 (`/etc/ufw/before6.rules`) para mantener paridad Dual-Stack:

```text
# /etc/ufw/before.rules (IPv4 — cadena ufw-before-input)
# Descartar paquetes TCP sin flags (Nmap NULL Scan: nmap -sN)
-A ufw-before-input -p tcp --tcp-flags ALL NONE -j DROP

# Descartar paquetes TCP con FIN, PSH y URG activas (Nmap Xmas Scan real: nmap -sX)
-A ufw-before-input -p tcp --tcp-flags ALL FIN,PSH,URG -j DROP

# Descartar paquetes TCP con todas las flags activas (Xmas extendido / malformado)
-A ufw-before-input -p tcp --tcp-flags ALL ALL -j DROP

# Descartar combinaciones TCP inválidas (SYN+FIN y SYN+RST)
-A ufw-before-input -p tcp --tcp-flags SYN,FIN SYN,FIN -j DROP
-A ufw-before-input -p tcp --tcp-flags SYN,RST SYN,RST -j DROP
```

```text
# /etc/ufw/before6.rules (IPv6 — cadena ufw6-before-input)
-A ufw6-before-input -p tcp --tcp-flags ALL NONE -j DROP
-A ufw6-before-input -p tcp --tcp-flags ALL FIN,PSH,URG -j DROP
-A ufw6-before-input -p tcp --tcp-flags ALL ALL -j DROP
-A ufw6-before-input -p tcp --tcp-flags SYN,FIN SYN,FIN -j DROP
-A ufw6-before-input -p tcp --tcp-flags SYN,RST SYN,RST -j DROP
```

### 8.2 Mitigación Dinámica con fail2ban

La utilidad fail2ban audita los registros de autenticación de `sshd` directamente desde `systemd-journald` (paquete `python3-systemd`) y aplica bloqueos en su propia tabla nativa `inet f2b-table` de `nftables` (cubriendo IPv4 e IPv6 simultáneamente):

```ini
# /etc/fail2ban/jail.local
[DEFAULT]
ignoreip = 127.0.0.1/8 ::1
banaction = nftables
banaction_allports = nftables[type=allports]
backend = systemd

bantime = 1h
bantime.increment = true
bantime.factor = 2
bantime.rndtime = 15m
bantime.maxtime = 1w
findtime = 10m
maxretry = 5

[sshd]
enabled = true
port = ssh
mode = normal
```

```bash
# Iniciar y habilitar el servicio
sudo systemctl enable --now fail2ban

# Consultar el estado de la cárcel SSH y las IPs bloqueadas
sudo fail2ban-client status sshd
```

### 8.3 Endurecimiento de Parámetros de Red en el Kernel (`sysctl`)

Crea un archivo de configuración dedicado en `/etc/sysctl.d/99-hardening.conf` para blindar la pila de red y el kernel contra ataques de inundación, manipulación de enrutamiento y *spoofing*:

```ini
# /etc/sysctl.d/99-hardening.conf
# Protección contra ataques de inundación TCP SYN (SYN Cookies) y TIME-WAIT assassination
net.ipv4.tcp_syncookies = 1
net.ipv4.tcp_rfc1337 = 1

# Desactivar redirecciones ICMP (vector común de ataques Man-in-the-Middle)
net.ipv4.conf.all.accept_redirects = 0
net.ipv4.conf.default.accept_redirects = 0
net.ipv4.conf.all.secure_redirects = 0
net.ipv4.conf.default.secure_redirects = 0
net.ipv6.conf.all.accept_redirects = 0
net.ipv6.conf.default.accept_redirects = 0
net.ipv4.conf.all.send_redirects = 0
net.ipv4.conf.default.send_redirects = 0

# Descartar paquetes con enrutamiento de origen estricto (Source Routing)
net.ipv4.conf.all.accept_source_route = 0
net.ipv4.conf.default.accept_source_route = 0
net.ipv6.conf.all.accept_source_route = 0
net.ipv6.conf.default.accept_source_route = 0

# Ignorar peticiones de broadcast ICMP (mitigación Smurf) y errores falsos
net.ipv4.icmp_echo_ignore_broadcasts = 1
net.ipv4.icmp_ignore_bogus_error_responses = 1

# Filtrado de Ruta Inversa (Reverse Path Filtering / Anti-IP Spoofing)
# Usar 2 (loose) en este archivo y en /etc/ufw/sysctl.conf si operas VPNs asimétricas (WireGuard/Tailscale)
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.default.rp_filter = 1

# Capacidad de la tabla Conntrack calibrada para 1 GB RAM (el prefijo '-' evita fallos si el módulo aún no carga)
-net.netfilter.nf_conntrack_max = 65536

# Endurecimiento base de memoria y kernel (ASLR, punteros del kernel, dmesg y core dumps SUID)
kernel.randomize_va_space = 2
kernel.kptr_restrict = 2
kernel.dmesg_restrict = 1
fs.suid_dumpable = 0
```

```bash
# Garantizar la carga temprana del módulo nf_conntrack al arranque y aplicar todo sysctl
echo 'nf_conntrack' | sudo tee /etc/modules-load.d/nf_conntrack.conf >/dev/null
sudo modprobe nf_conntrack
sudo sysctl --system
```

> [!TIP]
> **Impacto de Memoria en 1 GB de RAM:**  
> Cada entrada en la tabla Conntrack consume aproximadamente 352 bytes en el slab del kernel. Un límite de 65536 entradas garantiza capacidad para decenas de miles de conexiones simultáneas con un consumo de memoria máximo acotado a **~23 MB de RAM**, protegiendo al VPS frente a interrupciones por falta de memoria.

---

## 9. Auditoría Externa con Nmap: Validación de Estados

Para verificar desde el exterior la efectividad de tu firewall, ejecuta un escaneo SYN sigiloso desde una máquina remota:

```bash
# Escaneo forense de puertos con Nmap
nmap -sS -Pn -p 22,80,443,3000,5432 <IP_DE_TU_SERVIDOR>
```

### Interpretación de Resultados:

| Estado en Nmap | Significado Técnico | Nivel de Seguridad |
|---|---|---|
| filtered | El firewall ejecutó DROP. El paquete fue descartado silenciosamente; el atacante no sabe si el servidor existe o está apagado. | **Óptimo (Comportamiento UFW)** |
| closed | El kernel respondió con un paquete TCP RST. El puerto no tiene aplicación escuchando, pero confirma que el host está activo. | **Aceptable pero revela presencia** |
| open | Un socket en espacio de usuario respondió con SYN-ACK. El puerto está abierto y expuesto a conexiones. | **Solo para servicios públicos legítimos** |

---

## 10. Monitoreo y Logging de Paquetes sin Saturar el Disco

UFW registra los eventos de tráfico en `/var/log/ufw.log` o a través del diario de systemd:

```bash
# Configurar el nivel de log en nivel bajo para no saturar servidores con 1 GB de RAM
sudo ufw logging low

# Consultar en tiempo real los últimos paquetes bloqueados (usar -F para búsqueda literal)
sudo journalctl -k -f | grep -F '[UFW BLOCK]'
```

### Anatomía de una Entrada de Log de Bloqueo:
```text
[UFW BLOCK] IN=eth0 OUT= MAC=52:54:00:12:34:56 SRC=198.51.100.24 DST=203.0.113.10 LEN=40 TOS=0x00 PREC=0x00 TTL=245 ID=54321 PROTO=TCP SPT=49152 DPT=3306 WINDOW=1024 RES=0x00 SYN URGP=0
```
* **SRC:** Dirección IP del atacante.
* **DPT=3306:** Puerto objetivo que intentó vulnerar (ej. MySQL).
* **SYN:** Intento de inicio de conexión TCP que fue descartado en **0 ms**.

---

## 11. Guía de Operación y Comandos Diarios

| Comando | Propósito Operativo |
|---|---|
| sudo ufw status verbose | Despliega el estado general, políticas por defecto e interfaces de red asociadas. |
| sudo ufw status numbered | Despliega las reglas indexadas con número secuencial [ 1], [ 2] para operaciones de borrado. |
| sudo ufw delete \<número\> | Elimina de forma precisa la regla correspondiente al índice sin ambigüedad. |
| sudo ufw insert 1 allow ... | Inserta una regla en la posición superior de prioridad antes que las demás. |
| sudo ufw reload | Recarga las reglas en caliente sin reiniciar el servicio ni desconectar sesiones vivas. |
| sudo ufw reset | Restaura UFW a los valores de fábrica y desactiva el firewall. |

---

## Conclusión y Checklist de Validación

Un servidor configurado con estándares profesionales de ingeniería aplica el modelo de Defensa en Profundidad:

- [x] **Mínimo Privilegio:** Política Default Deny activa en UFW para tráfico entrante (`sudo ufw default deny incoming`).
- [x] **Protección Dual-Stack:** Parámetro `IPV6=yes` validado en `/etc/default/ufw`.
- [x] **Acceso Administrativo Seguro:** SSH permitido en puertos específicos, con limitación de tasa y temporizador de emergencia previo.
- [x] **Aislamiento de Sockets:** Bases de datos y microservicios internos enlazados estrictamente a `127.0.0.1`.
- [x] **Docker Controlado:** Ningún contenedor expuesto directamente en `0.0.0.0` saltándose las reglas del firewall.
- [x] **Filtrado Avanzado en Kernel:** Paquetes inválidos y escaneos sigilosos descartados en `/etc/ufw/before.rules` y `/etc/ufw/before6.rules`.
- [x] **Defensa Dinámica:** Servicio fail2ban auditando y expulsando intentos fallidos de autenticación.
- [x] **Endurecimiento de Kernel:** Parámetros TCP/IP y Conntrack calibrados en `/etc/sysctl.d/99-hardening.conf`.
- [x] **Auditoría Forense Externa:** Nmap confirmando el estado filtered en todos los puertos no públicos.

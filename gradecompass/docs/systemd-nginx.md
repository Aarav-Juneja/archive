# Running GradeCompass with nginx

This repo is a SvelteKit app that can be exported as static files. For nginx hosting, build it into `build/` and serve those files directly. A systemd app service is not needed unless you add server-only routes later.

The examples below assume:

- repo path: `/home/ubuntu/gradecompass`
- service user: `ubuntu`
- public hostname: `gradecompass.example.com`

Replace those values with your real path and subdomain.

## 1. Point DNS at the machine

Create an `A` or `AAAA` record for your subdomain pointing at this computer/server.

Example:

```text
gradecompass.example.com A 203.0.113.10
```

## 2. Install and build the static app

```bash
cd /home/ubuntu/gradecompass
bun install
bun run build
```

The output in `build/` is the deployable artifact.

## 3. Install the nginx site

Edit `deploy/nginx.gradecompass.conf` and replace `gradecompass.example.com` with your real subdomain.

Then enable it:

```bash
sudo cp deploy/nginx.gradecompass.conf /etc/nginx/sites-available/gradecompass
sudo ln -s /etc/nginx/sites-available/gradecompass /etc/nginx/sites-enabled/gradecompass
sudo nginx -t
sudo systemctl reload nginx
```

## 4. Add HTTPS

If you use Certbot:

```bash
sudo certbot --nginx -d gradecompass.example.com
```

Certbot will update the nginx server block for TLS and install renewal hooks.

## 5. Updating later

After pulling changes:

```bash
cd /home/ubuntu/gradecompass
bun install
bun run build
sudo systemctl reload nginx
```

## 6. Optional systemd build job

You do not need systemd for serving the app, because nginx serves `build/` directly. If you want systemd involved, use it for a timer or one-shot deployment job that runs `bun install && bun run build`, not for a long-running web process.

## 7. Local checks

Check through nginx:

```bash
curl -I http://gradecompass.example.com
```

Check a client-side route fallback:

```bash
curl -I http://gradecompass.example.com/grades/0
```

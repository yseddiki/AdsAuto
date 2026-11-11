/**
 * Expose le serveur local en HTTPS (le GPS de l'iPhone exige HTTPS) avec un tunnel Cloudflare rapide :
 * gratuit, sans compte, adresse en https://<mots-au-hasard>.trycloudflare.com qui change à chaque lancement.
 *
 *   npm run dev -- -p 3300     (dans un premier terminal)
 *   npm run tunnel             (dans un second ; port : TUNNEL_PORT, 3300 par défaut)
 *
 * Prérequis : l'outil cloudflared (une fois) :
 *   Windows : winget install --id Cloudflare.cloudflared
 *   macOS   : brew install cloudflared
 *   Linux   : https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/
 */
import { spawn } from "node:child_process";

const port = Number(process.env.TUNNEL_PORT ?? process.argv[2] ?? 3300);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("Port invalide.");
  process.exit(1);
}

console.log(`Tunnel HTTPS vers http://localhost:${port} …`);
console.log("Ouvrez sur le téléphone l'adresse https://….trycloudflare.com affichée ci-dessous, suivie de /conduite.\n");

const child = spawn("cloudflared", ["tunnel", "--no-autoupdate", "--url", `http://localhost:${port}`], { stdio: "inherit", shell: process.platform === "win32" });
child.on("error", () => {
  console.error(
    [
      "",
      "cloudflared est introuvable. Installez-le une fois, puis relancez « npm run tunnel » :",
      "  Windows : winget install --id Cloudflare.cloudflared   (puis rouvrez le terminal)",
      "  macOS   : brew install cloudflared",
      "  Linux   : https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/",
    ].join("\n"),
  );
  process.exit(1);
});
child.on("exit", (code) => {
  if (code === 9009 || code === 127) {
    console.error("\ncloudflared est introuvable : Windows « winget install --id Cloudflare.cloudflared », macOS « brew install cloudflared ».");
  }
  process.exit(code ?? 0);
});

# F03-B1a-2-R1 — Diagnostic des services permanents

| Sonde | Résultat |
| --- | --- |
| `docker context show` | Contexte `desktop-linux`. |
| `curl --max-time 4 --unix-socket "$HOME/.docker/run/docker.sock" -fsS http://localhost/_ping` | Délai dépassé, aucune réponse reçue. |
| `curl --max-time 4 -4fsS http://127.0.0.1:3000/health` | Délai dépassé, code HTTP 000. |
| `curl --max-time 5 -6fsS http://localhost:3000/login` | HTTP 200. |
| `lsof -nP -iTCP:PORT -sTCP:LISTEN` | Docker PID 31900 sur 127.0.0.1:3000. Next.js PID 65539 sur [::1]:3000. Firestore PID 9670 sur 127.0.0.1:18081. Auth PID 9585 sur 127.0.0.1:19099. |

L’observation confirme les écoutes permanentes et l’indisponibilité de la sonde Docker. L’état du conteneur, sa configuration effective, ses derniers journaux et les deux bootstraps restent non vérifiés pendant R1. Le dernier relevé B1a-2 avait observé le projet `demo-ikbs-l1a` et les deux flags à 0.

L’hypothèse est un moteur ou un canal Docker Desktop qui accepte la connexion locale sans livrer de réponse. Un timeout n’établit ni l’arrêt du conteneur ni la cause interne. Pour un rétablissement autorisé, vérifier d’abord l’état de Docker Desktop, puis le contexte et `/_ping`. Dès que le moteur répond, inspecter uniquement `api-ikbs`, ses journaux expurgés, les volumes, le projet et les flags 0/0. Si Fastify reste indisponible, établir la cause à partir de ces preuves et autoriser séparément la correction ciblée. La qualification R1 n’a effectué aucune intervention permanente.

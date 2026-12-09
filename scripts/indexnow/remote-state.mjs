import { spawn } from "node:child_process"

// Relative to the existing deployment user's home, never inside the webroot.
import { INDEXNOW_STATE_DIRECTORY as DIRECTORY } from "../indexnow-config.mjs"
// Successful production SSH setup took about 70 seconds on two deployment
// runs. Keep a finite timeout, but allow that connection/handshake to finish.
const CONNECT_TIMEOUT_SECONDS = 90

function failureCategory(output) {
  if (
    /rrsync|only.*(?:rsync|sftp)|(?:rsync|sftp).*only|restricted.*command|command.*(?:not permitted|not allowed|denied)/i.test(
      output,
    )
  )
    return "restricted-command"
  if (/host key verification failed|remote host identification has changed/i.test(output))
    return "host-key"
  if (
    /permission denied.*publickey|authentication failed|no supported authentication|sign_and_send_pubkey.*failed/i.test(
      output,
    )
  )
    return "authentication"
  if (
    /connection (?:refused|timed out|closed)|no route to host|could not resolve hostname|network is unreachable/i.test(
      output,
    )
  )
    return "connection"
  if (/permission denied|operation not permitted|read-only file system/i.test(output))
    return "state-permissions"
  if (/(?:sh|bash|dash):.*(?:syntax error|not found)/i.test(output)) return "remote-shell"
  return "unclassified"
}

async function ssh(operation, command, input = "") {
  const { DEPLOY_HOST: host, DEPLOY_USER: user, DEPLOY_PORT: port } = process.env
  if (!host || !user || !/^\d+$/.test(port || ""))
    throw new Error("Deployment SSH configuration is missing")
  return new Promise((resolve, reject) => {
    const child = spawn(
      "ssh",
      [
        "-o",
        "BatchMode=yes",
        "-o",
        `ConnectTimeout=${CONNECT_TIMEOUT_SECONDS}`,
        "-p",
        port,
        `${user}@${host}`,
        command,
      ],
      { stdio: ["pipe", "pipe", "pipe"] },
    )
    let output = ""
    let diagnostic = ""
    child.stdout.on("data", (data) => {
      output += data
    })
    // Classify stderr in memory, never echo it: SSH diagnostics can contain
    // secret-backed host/user configuration or unrestricted remote output.
    child.stderr.on("data", (data) => {
      if (diagnostic.length < 8192) diagnostic += data.toString().slice(0, 8192 - diagnostic.length)
    })
    child.on("error", () =>
      reject(new Error(`Could not start publication-state SSH ${operation} connection`)),
    )
    child.stdin.on("error", () => {})
    child.on("close", (code, signal) => {
      if (code === 0) return resolve(output)
      const category = failureCategory(`${diagnostic}\n${output}`)
      const exit = signal ? `signal ${signal}` : `exit ${code}`
      reject(
        new Error(
          `Publication-state SSH ${operation} failed [${category}, ${exit}]. Remote output was withheld; do not loosen deployment key restrictions without checking the cause`,
        ),
      )
    })
    child.stdin.end(input)
  })
}

export async function loadRemoteState() {
  const text = await ssh(
    "read",
    `if test -f ${DIRECTORY}/state.json; then cat ${DIRECTORY}/state.json; else printf 'null\\n'; fi`,
  )
  try {
    return JSON.parse(text)
  } catch {
    // JSON.parse errors may quote the remote response; avoid leaking it.
    throw new Error(
      "Publication-state SSH read returned invalid JSON; check command restrictions or state-file contents. Remote output was withheld",
    )
  }
}

export async function saveRemoteState(state) {
  await ssh(
    "write",
    `umask 077; mkdir -p ${DIRECTORY} && cat > ${DIRECTORY}/state.json.tmp && mv ${DIRECTORY}/state.json.tmp ${DIRECTORY}/state.json`,
    `${JSON.stringify(state, null, 2)}\n`,
  )
}

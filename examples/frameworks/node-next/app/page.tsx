"use client";

import { FormEvent, useState } from "react";

type ChatMessage = { role: "user" | "assistant"; content: string };
type TaskRunResult = { id: string; status: string; selectedMode: string };
type ChatResult = {
  answer?: string;
  viraMode?: "on" | "off";
  observation?: { state?: string; status?: number | null };
  runtimeCheck?: { state: string; taskRunId?: string; mode?: string; status?: string; verification?: string } | null;
  taskRun?: TaskRunResult;
  status?: string;
  modelInvoked?: boolean;
  error?: string;
  note?: string;
  readbackToken?: string;
  readbackUnavailable?: boolean;
  managedResult?: { outputs: {nodeKey:string;semanticTaskKey:string;output:unknown}[]; finalAnswerVerified:false;clientExecutionAllowed:false };
};

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [viraMode, setViraMode] = useState<"off" | "on">("off");
  const [observe, setObserve] = useState(false);
  const [showRuntimeCheck, setShowRuntimeCheck] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [readbackToken,setReadbackToken] = useState<string>();
  const [managedResult,setManagedResult] = useState<ChatResult["managedResult"]>();
  async function refreshRun() {
    if (!readbackToken || busy) return;
    setBusy(true); setManagedResult(undefined);
    try {
      const response=await fetch("/api/support",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"readback",readbackToken}),cache:"no-store"});
      const result=await response.json() as ChatResult;
      if (!response.ok) { setNotice("Readback not confirmed. No new task or model call was requested."); return; }
      if (result.managedResult?.clientExecutionAllowed===false && result.managedResult.finalAnswerVerified===false) {
        setManagedResult(result.managedResult);
        setNotice("Completed managed TaskRun result. This is not a separately verified chatbot answer.");
      } else setNotice(`TaskRun ${result.taskRun?.selectedMode ?? ""}: ${result.taskRun?.status ?? "unknown"}. No managed result available for display.`);
    } catch { setNotice("Readback failed. No new execution was requested."); }
    finally { setBusy(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = input.trim();
    if (!content || busy) return;
    const nextMessages = [...messages, { role: "user" as const, content }];
    setMessages(nextMessages);
    setInput("");
    setBusy(true);
    setNotice("");
    setReadbackToken(undefined);setManagedResult(undefined);
    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "content-type": "application/json", "idempotency-key": crypto.randomUUID() },
        body: JSON.stringify({ viraMode, observe, showRuntimeCheck, messages: nextMessages.slice(-20) }),
      });
      const result = await response.json() as ChatResult;
      if (response.ok && result.readbackToken) setReadbackToken(result.readbackToken);
      if (result.answer && response.ok && viraMode==="off") setMessages([...nextMessages, { role: "assistant", content: result.answer }]);
      if (result.status === "TASKRUN_ACCEPTED_PENDING_VERIFIED_CHAT_RESPONSE") {
        setNotice(`AUTO TaskRun admitted (${result.taskRun?.selectedMode ?? "mode pending"}; ${result.taskRun?.status ?? "pending"}). No verified model answer was returned. TaskRun ID: ${result.taskRun?.id ?? "unknown"}. The example never bypasses runtime verification.`);
      } else if (result.status === "TASKRUN_NOT_ADMITTED") {
        setNotice("AUTO TaskRun was not admitted. No model call was made.");
      } else if (!response.ok) {
        setNotice(`Request stopped: ${result.error ?? result.status ?? `HTTP ${response.status}`}.`);
      } else if (result.observation?.state && result.observation.state !== "not_requested") {
        setNotice(`Baseline completed. Optional observation: ${result.observation.state}.`);
      }
      if (result.readbackUnavailable) {
        setNotice("TaskRun admitted, but an owner readback ticket could not be confirmed. Do not re-submit automatically.");
      } else if (result.runtimeCheck) {
        setNotice(`TaskRun ${result.runtimeCheck.taskRunId ?? ""}: ${result.runtimeCheck.mode ?? ""} / ${result.runtimeCheck.status ?? ""}. Post-model verification is not exposed by this public sample; execution status is not a verified answer.`);
      }
    } catch {
      setNotice("The request could not be completed.");
    } finally { setBusy(false); }
  }

  return (
    <main className="shell">
      <header className="header">
        <a className="brand" href="/" aria-label="Vira home">vira</a>
        <div><p className="eyebrow">CANONICAL TASKRUN INTEGRATION EXAMPLE</p><h1>Support assistant</h1></div>
        <span className="access">Under active development</span>
      </header>
      <section className="controls" aria-label="Chat settings">
        <fieldset className="mode-picker">
          <legend>Vira behavior</legend>
          <div className="segmented">
            <button type="button" aria-pressed={viraMode === "off"} onClick={() => { setViraMode("off"); setShowRuntimeCheck(false); }}>OFF · baseline</button>
            <button type="button" aria-pressed={viraMode === "on"} onClick={() => setViraMode("on")}>ON · AUTO TaskRun</button>
          </div>
        </fieldset>
        <label className="check-option">
          <input type="checkbox" checked={observe} disabled={viraMode === "on"} onChange={(event) => setObserve(event.target.checked)} />
          <span><strong>Send baseline observation</strong><small>Optional, metadata-only, for OFF baseline.</small></span>
        </label>
        <label className={`check-option ${viraMode === "off" ? "muted" : ""}`}>
          <input type="checkbox" checked={showRuntimeCheck} disabled={viraMode === "off"} onChange={(event) => setShowRuntimeCheck(event.target.checked)} />
          <span><strong>Show TaskRun state</strong><small>Admission/status, not a verified chatbot answer.</small></span>
        </label>
      </section>
      <section className="chat" aria-label="Support chat">
        {messages.length === 0 ? (
          <div className="empty"><h2>Two paths, without inventing success.</h2><p>OFF calls your configured model. ON submits AUTO TaskRun and shows its real status. A verified chatbot response requires the full provider and post-model verification handoff, which this public sample does not claim.</p></div>
        ) : (
          <ol className="messages" aria-live="polite">
            {messages.map((message, index) => <li className={message.role} key={`${index}-${message.role}`}><span>{message.role === "user" ? "You" : "Assistant"}</span><p>{message.content}</p></li>)}
            {busy && <li className="assistant"><span>Assistant</span><p className="pending">Working…</p></li>}
          </ol>
        )}
        {notice && <p className="notice" role="status">{notice}</p>}
        {readbackToken && <button type="button" disabled={busy} onClick={refreshRun}>Read existing TaskRun</button>}
        {managedResult && <section aria-label="Managed TaskRun result" className="notice"><strong>Managed result (not a verified chatbot answer)</strong>{managedResult.outputs.map(item=><div key={item.nodeKey}><p>{item.semanticTaskKey}</p><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{typeof item.output==="string"?item.output:JSON.stringify(item.output,null,2)}</pre></div>)}</section>}
        <form className="composer" onSubmit={submit}>
          <label className="sr-only" htmlFor="message">Message</label>
          <textarea id="message" value={input} onChange={(event) => setInput(event.target.value)} maxLength={4000} placeholder="Ask a support question…" rows={2} required />
          <button type="submit" disabled={busy || !input.trim()}>{busy ? "Sending…" : "Send"}</button>
        </form>
        <p className="footnote">Local-only integration sample. Local demo only. Managed output is shown separately and never fed back as an assistant message. Add end-user identity, authorization and rate limiting before any public deployment.</p>
      </section>
    </main>
  );
}

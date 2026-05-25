import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#c084fc";

const ABI = [
  { name: "submit", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "description", type: "string" }, { name: "category", type: "string" }, { name: "budget", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "vote", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "upvote", type: "bool" }], outputs: [] },
  { name: "decide", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }, { name: "approve", type: "bool" }], outputs: [] },
  { name: "getProposal", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "author", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "category", type: "string" }, { name: "budget", type: "uint256" }, { name: "status", type: "uint8" }, { name: "upvotes", type: "uint256" }, { name: "downvotes", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ type: "tuple[]", components: [{ name: "author", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "category", type: "string" }, { name: "budget", type: "uint256" }, { name: "status", type: "uint8" }, { name: "upvotes", type: "uint256" }, { name: "downvotes", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyProposals", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "hasVoted", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }, { name: "addr", type: "address" }], outputs: [{ type: "bool" }] },
  { name: "admin", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
  { name: "totalProposals", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const STATUS_LABELS = ["Open", "Approved", "Rejected"];
const STATUS_COLORS = ["#f59e0b", "#4ade80", "#fb7185"];

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

type Prop = { author: string; title: string; description: string; category: string; budget: bigint; status: number; upvotes: bigint; downvotes: bigint };

function PropCard({ prop, idx }: { prop: Prop; idx: number }) {
  const { address } = useAccount();
  const { data: voted } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasVoted", args: [BigInt(idx), address ?? "0x0000000000000000000000000000000000000000"] });
  const { data: adminAddr } = useReadContract({ address: ADDR, abi: ABI, functionName: "admin" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  const isAdmin = address?.toLowerCase() === (adminAddr as string)?.toLowerCase();
  const st = Number(prop.status);
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontWeight: 700 }}>{prop.title}</span>
        <span style={{ fontSize: 12, padding: "2px 8px", borderRadius: 12, background: STATUS_COLORS[st] + "22", color: STATUS_COLORS[st] }}>{STATUS_LABELS[st]}</span>
      </div>
      <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>{prop.description}</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>{prop.category} • Budget: {formatEther(prop.budget)} ETH</div>
      <div style={{ display: "flex", gap: 12, fontSize: 13, marginBottom: 10 }}>
        <span style={{ color: "#4ade80" }}>👍 {prop.upvotes.toString()}</span>
        <span style={{ color: "#fb7185" }}>👎 {prop.downvotes.toString()}</span>
      </div>
      {st === 0 && !voted && (
        <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
          <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "vote", args: [BigInt(idx), true] })} disabled={isPending || isLoading}>👍 Support</button>
          <button style={{ ...s.btn, background: "#1e2533", color: "#fb7185", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "vote", args: [BigInt(idx), false] })} disabled={isPending || isLoading}>👎 Oppose</button>
        </div>
      )}
      {isAdmin && st === 0 && (
        <div style={{ display: "flex", gap: 8 }}>
          <button style={{ ...s.btn, background: "#4ade80", fontSize: 12, padding: "6px 12px" }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "decide", args: [BigInt(idx), true] })}>✓ Approve</button>
          <button style={{ ...s.btn, background: "#fb7185", fontSize: 12, padding: "6px 12px" }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "decide", args: [BigInt(idx), false] })}>✗ Reject</button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"feed" | "submit">("feed");
  const [form, setForm] = useState({ title: "", description: "", category: "Product", budget: "0" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: recent } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [20n] });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalProposals" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>📬 ProposalBox</div><div style={{ fontSize: 13, color: "#64748b" }}>Submit & vote on proposals • {total?.toString() ?? 0} proposals</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to submit or vote on proposals</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "feed")} onClick={() => setTab("feed")}>All Proposals</button>
            <button style={s.tab(tab === "submit")} onClick={() => setTab("submit")}>Submit Proposal</button>
          </div>
          {tab === "feed" && <div>{(recent as Prop[])?.length ? (recent as Prop[]).map((p, i) => <PropCard key={i} prop={p} idx={Number(total ?? 0) - 1 - i} />) : <div style={{ color: "#64748b", padding: 20 }}>No proposals yet</div>}</div>}
          {tab === "submit" && (
            <div style={s.card}>
              <label style={s.label}>Title</label>
              <input style={s.input} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Add dark mode to the app..." />
              <label style={s.label}>Description</label>
              <textarea style={{ ...s.input, minHeight: 80, resize: "vertical" as const }} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Detailed proposal..." />
              <label style={s.label}>Category</label>
              <select style={s.input} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                {["Product", "Design", "Technical", "Community", "Marketing"].map(c => <option key={c}>{c}</option>)}
              </select>
              <label style={s.label}>Budget Request (ETH)</label>
              <input type="number" style={s.input} value={form.budget} onChange={e => setForm({ ...form, budget: e.target.value })} step="0.01" />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "submit", args: [form.title, form.description, form.category, parseEther(form.budget || "0")] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Submitting..." : "Submit Proposal"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

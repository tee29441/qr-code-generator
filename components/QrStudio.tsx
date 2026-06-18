"use client";

import {
  Download,
  IdCard,
  Link2,
  MessageSquareText,
  QrCode,
  Sparkles,
  Wifi,
} from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";

type QrType = "url" | "text" | "wifi" | "vcard";

const qrTypes = [
  { id: "url" as const, label: "URL", icon: Link2 },
  { id: "text" as const, label: "Text", icon: MessageSquareText },
  { id: "wifi" as const, label: "WiFi", icon: Wifi },
  { id: "vcard" as const, label: "vCard", icon: IdCard },
];

function escapeWifi(value: string) {
  return value.replace(/([\\;,":])/g, "\\$1");
}

function escapeVCard(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

function triggerDownload(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function QrStudio() {
  const [type, setType] = useState<QrType>("url");
  const [url, setUrl] = useState("https://example.com");
  const [text, setText] = useState("สวัสดีจาก Prism QR Studio!");
  const [ssid, setSsid] = useState("My WiFi");
  const [password, setPassword] = useState("");
  const [security, setSecurity] = useState("WPA");
  const [hidden, setHidden] = useState(false);
  const [firstName, setFirstName] = useState("สมชาย");
  const [lastName, setLastName] = useState("ใจดี");
  const [phone, setPhone] = useState("0812345678");
  const [email, setEmail] = useState("hello@example.com");
  const [company, setCompany] = useState("");
  const [website, setWebsite] = useState("");
  const [foreground, setForeground] = useState("#221A4C");
  const [background, setBackground] = useState("#FFFFFF");
  const [frameText, setFrameText] = useState("SCAN ME");
  const [svg, setSvg] = useState("");
  const [error, setError] = useState("");

  const payload = useMemo(() => {
    if (type === "url") return url.trim() || "https://example.com";
    if (type === "text") return text || " ";
    if (type === "wifi") {
      return `WIFI:T:${security};S:${escapeWifi(ssid)};P:${escapeWifi(password)};H:${hidden ? "true" : "false"};;`;
    }
    return [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `N:${escapeVCard(lastName)};${escapeVCard(firstName)};;;`,
      `FN:${escapeVCard(`${firstName} ${lastName}`.trim())}`,
      phone && `TEL;TYPE=CELL:${phone}`,
      email && `EMAIL:${email}`,
      company && `ORG:${escapeVCard(company)}`,
      website && `URL:${website}`,
      "END:VCARD",
    ].filter(Boolean).join("\n");
  }, [type, url, text, security, ssid, password, hidden, firstName, lastName, phone, email, company, website]);

  useEffect(() => {
    let active = true;
    QRCode.toString(payload, {
      type: "svg",
      errorCorrectionLevel: "H",
      margin: 2,
      color: { dark: foreground, light: background },
      width: 420,
    })
      .then((result) => {
        if (active) {
          setSvg(result);
          setError("");
        }
      })
      .catch(() => {
        if (active) setError("ข้อมูลยาวเกินไป กรุณาลดจำนวนตัวอักษร");
      });
    return () => {
      active = false;
    };
  }, [payload, foreground, background]);

  async function exportPng() {
    const qrDataUrl = await QRCode.toDataURL(payload, {
      errorCorrectionLevel: "H",
      margin: 2,
      width: 1200,
      color: { dark: foreground, light: background },
    });
    const canvas = document.createElement("canvas");
    const labelHeight = frameText.trim() ? 180 : 0;
    canvas.width = 1200;
    canvas.height = 1200 + labelHeight;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const image = new Image();
    image.onload = () => {
      context.drawImage(image, 0, 0, 1200, 1200);
      if (labelHeight) {
        context.fillStyle = foreground;
        context.fillRect(48, 1168, 1104, 150);
        context.fillStyle = background;
        context.font = "700 64px Arial, sans-serif";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(frameText.toUpperCase(), 600, 1243, 1000);
      }
      const link = document.createElement("a");
      link.download = "prism-qr-code.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    image.src = qrDataUrl;
  }

  async function exportSvg() {
    const qrSvg = await QRCode.toString(payload, {
      type: "svg",
      errorCorrectionLevel: "H",
      margin: 2,
      color: { dark: foreground, light: background },
      width: 1200,
    });
    if (!frameText.trim()) {
      triggerDownload(qrSvg, "prism-qr-code.svg", "image/svg+xml");
      return;
    }
    const safeText = frameText.replace(/[<>&"']/g, (character) => ({
      "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;",
    })[character] ?? character);
    const qrBody = qrSvg.replace(/<\?xml[^>]*>/, "").replace(
      /<svg[^>]*>([\s\S]*)<\/svg>/,
      "$1",
    );
    const framedSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1380" viewBox="0 0 1200 1380">
<rect width="1200" height="1380" fill="${background}"/>
<svg width="1200" height="1200" viewBox="0 0 1200 1200">${qrBody}</svg>
<rect x="48" y="1168" width="1104" height="150" rx="22" fill="${foreground}"/>
<text x="600" y="1264" text-anchor="middle" font-family="Arial, sans-serif" font-size="64" font-weight="700" fill="${background}">${safeText.toUpperCase()}</text>
</svg>`;
    triggerDownload(framedSvg, "prism-qr-code.svg", "image/svg+xml");
  }

  return (
    <main>
      <div className="orb orb-one" />
      <div className="orb orb-two" />
      <nav className="topbar">
        <a className="brand" href="#" aria-label="Prism QR Studio">
          <span className="brand-mark"><QrCode size={24} /></span>
          <span>Prism<span>QR</span></span>
        </a>
        <div className="nav-pill"><Sparkles size={15} /> สร้างฟรี · ไม่เก็บข้อมูล</div>
      </nav>

      <section className="hero">
        <div className="eyebrow"><span /> QR CODE GENERATOR</div>
        <h1>เปลี่ยนทุกไอเดีย<br />ให้<span>สแกนได้</span>ในพริบตา</h1>
        <p>สร้าง QR Code สีสันสดใส ปรับแต่งได้ตามใจ<br className="desktop-break" /> พร้อมดาวน์โหลดไปใช้งานทันที</p>
      </section>

      <section className="studio-shell">
        <div className="editor-panel">
          <div className="section-heading">
            <span className="step">1</span>
            <div><h2>เลือกประเภทข้อมูล</h2><p>QR ของคุณจะพาไปที่ไหน?</p></div>
          </div>

          <div className="type-tabs">
            {qrTypes.map(({ id, label, icon: Icon }) => (
              <button key={id} className={type === id ? "active" : ""} onClick={() => setType(id)}>
                <Icon size={19} /> {label}
              </button>
            ))}
          </div>

          <div className="fields">
            {type === "url" && <Field label="URL เว็บไซต์"><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com" /></Field>}
            {type === "text" && <Field label="ข้อความ"><textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder="พิมพ์ข้อความของคุณ..." /></Field>}
            {type === "wifi" && <>
              <Field label="ชื่อ WiFi (SSID)"><input value={ssid} onChange={(e) => setSsid(e.target.value)} placeholder="ชื่อเครือข่าย" /></Field>
              <div className="field-row">
                <Field label="รหัสผ่าน"><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="รหัสผ่าน" /></Field>
                <Field label="ความปลอดภัย"><select value={security} onChange={(e) => setSecurity(e.target.value)}><option>WPA</option><option>WEP</option><option value="nopass">ไม่มีรหัส</option></select></Field>
              </div>
              <label className="check"><input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} /><span /> ซ่อนชื่อเครือข่าย</label>
            </>}
            {type === "vcard" && <>
              <div className="field-row">
                <Field label="ชื่อ"><input value={firstName} onChange={(e) => setFirstName(e.target.value)} /></Field>
                <Field label="นามสกุล"><input value={lastName} onChange={(e) => setLastName(e.target.value)} /></Field>
              </div>
              <div className="field-row">
                <Field label="เบอร์โทร"><input value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
                <Field label="อีเมล"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
              </div>
              <div className="field-row">
                <Field label="บริษัท"><input value={company} onChange={(e) => setCompany(e.target.value)} /></Field>
                <Field label="เว็บไซต์"><input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://" /></Field>
              </div>
            </>}
          </div>

          <div className="divider" />
          <div className="section-heading compact">
            <span className="step coral">2</span>
            <div><h2>แต่งสีให้โดดเด่น</h2><p>เลือกคู่สีที่เป็นคุณ</p></div>
          </div>
          <div className="customize-grid">
            <ColorField label="สี QR Code" value={foreground} onChange={setForeground} />
            <ColorField label="สีพื้นหลัง" value={background} onChange={setBackground} />
          </div>
          <Field label="ข้อความบนกรอบ (ไม่บังคับ)"><input value={frameText} maxLength={24} onChange={(e) => setFrameText(e.target.value)} placeholder="เช่น SCAN ME" /></Field>
        </div>

        <aside className="preview-panel">
          <div className="preview-top">
            <span>LIVE PREVIEW</span>
            <span className="live-dot"><i /> อัปเดตอัตโนมัติ</span>
          </div>
          <div className="qr-stage">
            <div className="spark spark-a">✦</div>
            <div className="spark spark-b">✦</div>
            <div className="qr-card" style={{ background }}>
              {svg && !error ? <div className="qr-image" dangerouslySetInnerHTML={{ __html: svg }} /> : <div className="qr-error">{error}</div>}
              {frameText.trim() && <div className="frame-label" style={{ background: foreground, color: background }}>{frameText}</div>}
            </div>
          </div>
          <div className="scan-hint">ลองใช้กล้องมือถือสแกนดูได้เลย!</div>
          <div className="download-row">
            <button className="download primary" onClick={exportPng} disabled={!!error}><Download size={18} /> ดาวน์โหลด PNG</button>
            <button className="download secondary" onClick={exportSvg} disabled={!!error}><Download size={18} /> SVG</button>
          </div>
          <p className="privacy-note">ข้อมูลทั้งหมดประมวลผลบนอุปกรณ์ของคุณ 🔒</p>
        </aside>
      </section>

      <footer>สร้างด้วยสีสันและความตั้งใจ <span>♥</span> · PrismQR Studio</footer>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <div className="color-input">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
        <input value={value.toUpperCase()} onChange={(e) => /^#[0-9A-Fa-f]{0,6}$/.test(e.target.value) && onChange(e.target.value)} aria-label={`${label} hex`} />
      </div>
    </label>
  );
}

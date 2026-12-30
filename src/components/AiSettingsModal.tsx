import React, { useState } from 'react';
import { Sparkles, X, CheckCircle2, Trash2 } from 'lucide-react';

interface AiSettingsModalProps {
  open: boolean;
  onClose: () => void;
  userApiKey: string;
  aiAvailableOnServer: boolean;
  isAiActive: boolean;
  aiLoading: boolean;
  aiError: string | null;
  onSaveKey: (key: string) => void;
  onRunAiNow: (overrideKey?: string) => void;
}

export const AiSettingsModal: React.FC<AiSettingsModalProps> = ({
  open,
  onClose,
  userApiKey,
  aiAvailableOnServer,
  isAiActive,
  aiLoading,
  aiError,
  onSaveKey,
  onRunAiNow,
}) => {
  const [draftKey, setDraftKey] = useState(userApiKey);

  if (!open) return null;

  const handleSaveAndRun = () => {
    const cleaned = draftKey.trim();
    onSaveKey(cleaned);
    if (cleaned || aiAvailableOnServer) {
      onRunAiNow(cleaned);
    }
    onClose();
  };

  const handleClear = () => {
    setDraftKey('');
    onSaveKey('');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-paper" onClick={(e) => e.stopPropagation()}>
        <div className="modal-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} />
            ตั้งค่า Gemini AI (เสริมสไลด์ 02–04)
          </span>
          <button className="btn-paper" onClick={onClose} aria-label="ปิดหน้าต่าง">
            <X size={15} />
          </button>
        </div>

        <p style={{ fontSize: 13.5, color: '#5c5248', margin: '0 0 12px' }}>
          โดยปกติเว็บจะวิเคราะห์เชิงคุณภาพ (สไลด์ 02–04) ให้อัตโนมัติฟรี 100% จากงบและข่าวจริง
          แต่ถ้าใส่ <strong>Gemini API Key</strong> ระบบจะเขียนบทวิเคราะห์ข่าวอารมณ์ตลาด โมเดลธุรกิจ และคูเมืองเป็นภาษาไทยลึกสไตล์คลิปตัวอย่างให้ทันที
        </p>

        <div
          style={{
            padding: '8px 12px',
            border: '1.2px solid #d9cebc',
            background: aiAvailableOnServer ? '#e7f0e9' : '#f4eee1',
            fontSize: 12.5,
            marginBottom: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <CheckCircle2 size={15} color={aiAvailableOnServer ? '#2c6b47' : '#84786b'} />
          <span>
            {aiAvailableOnServer
              ? 'เซิร์ฟเวอร์ Netlify ตั้งค่า GEMINI_API_KEY ไว้แล้ว (ใช้งาน AI ได้ทันทีโดยไม่ต้องกรอกคีย์เพิ่ม)'
              : 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์ — สามารถกรอกคีย์ส่วนตัวด้านล่าง (เก็บเฉพาะในเบราว์เซอร์ของคุณเท่านั้น)'}
          </span>
        </div>

        <label style={{ fontSize: 12.5, fontWeight: 700, display: 'block' }}>
          Gemini API Key ส่วนตัว (เก็บใน localStorage ของเบราว์เซอร์เท่านั้น)
        </label>
        <input
          type="password"
          className="modal-input"
          placeholder="AIzaSy..."
          value={draftKey}
          onChange={(e) => setDraftKey(e.target.value)}
        />

        {aiError && (
          <div className="warning-box" style={{ marginBottom: 12 }}>
            {aiError}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            {userApiKey && (
              <button type="button" className="btn-paper" onClick={handleClear}>
                <Trash2 size={14} /> ลบคีย์ออก
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn-paper" onClick={onClose}>
              ยกเลิก
            </button>
            <button
              type="button"
              className="btn-paper active"
              onClick={handleSaveAndRun}
              disabled={aiLoading}
            >
              <Sparkles size={14} />
              {isAiActive ? 'บันทึกและวิเคราะห์ใหม่ด้วย AI' : 'บันทึกและวิเคราะห์ด้วย AI'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

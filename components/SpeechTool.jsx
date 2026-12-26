'use client';

import { useState } from 'react';
import { Icon } from './Icons';
import { tt } from '@/lib/toolStrings';

const VOICES = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'];

export default function SpeechTool({ lang, providers, canTts, canStt }) {
  const tr = tt(lang);
  const [tab, setTab] = useState('tts');

  const [text, setText] = useState('');
  const [voice, setVoice] = useState(VOICES[0]);
  const [speed, setSpeed] = useState(1);
  const [audio, setAudio] = useState(null);
  const [ttsBusy, setTtsBusy] = useState(false);
  const [ttsError, setTtsError] = useState('');

  const [file, setFile] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [sttBusy, setSttBusy] = useState(false);
  const [sttError, setSttError] = useState('');

  async function speak(e) {
    e.preventDefault();
    setTtsBusy(true);
    setTtsError('');
    setAudio(null);
    try {
      const res = await fetch('/api/tools/tts', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text, voice, speed, lang }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setTtsError(data.message || tr('failed'));
      else setAudio(data);
    } catch {
      setTtsError(tr('failed'));
    } finally {
      setTtsBusy(false);
    }
  }

  async function transcribe(e) {
    e.preventDefault();
    if (!file) return;
    setSttBusy(true);
    setSttError('');
    setTranscript('');
    try {
      const form = new FormData();
      form.append('audio', file);
      form.append('lang', lang);
      const res = await fetch('/api/tools/stt', { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setSttError(data.message || tr('failed'));
      else setTranscript(data.text || '');
    } catch {
      setSttError(tr('failed'));
    } finally {
      setSttBusy(false);
    }
  }

  return (
    <div className="card">
      <div className="model-pills" style={{ marginBottom: 16 }}>
        <button className={`pill ${tab === 'tts' ? 'active' : ''}`} onClick={() => setTab('tts')} type="button">
          {tr('speak')}
        </button>
        <button className={`pill ${tab === 'stt' ? 'active' : ''}`} onClick={() => setTab('stt')} type="button">
          {tr('transcribe')}
        </button>
      </div>

      {tab === 'tts' ? (
        <form onSubmit={speak}>
          <div className="field">
            <label className="label">{tr('text')}</label>
            <textarea className="textarea" value={text} onChange={(e) => setText(e.target.value)} rows={4} required />
          </div>
          <div className="grid cols-2">
            <div className="field">
              <label className="label">{tr('voice')}</label>
              <select className="select" value={voice} onChange={(e) => setVoice(e.target.value)}>
                {VOICES.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="label">{tr('speed')}: {speed.toFixed(1)}x</label>
              <input type="range" min="0.5" max="2" step="0.1" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
            </div>
          </div>
          <div className="row">
            <button className="btn primary" type="submit" disabled={ttsBusy || !canTts}>
              <Icon name="bolt" size={16} />
              {ttsBusy ? tr('running') : tr('speak')}
            </button>
            {!canTts && <span className="hint">{tr('ttsNote')}</span>}
          </div>
          {ttsError && <p className="error-text" style={{ marginTop: 12 }}>{ttsError}</p>}
          {audio && (
            <div style={{ marginTop: 16 }}>
              <audio controls src={`data:${audio.mime};base64,${audio.b64}`} style={{ width: '100%' }} />
              <a className="btn sm" style={{ marginTop: 10 }} href={`data:${audio.mime};base64,${audio.b64}`} download="speech.mp3">
                {tr('download')}
              </a>
            </div>
          )}
        </form>
      ) : (
        <form onSubmit={transcribe}>
          <div className="field">
            <label className="label">{tr('uploadAudio')}</label>
            <input className="input" type="file" accept="audio/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </div>
          <div className="row">
            <button className="btn primary" type="submit" disabled={sttBusy || !file || !canStt}>
              <Icon name="bolt" size={16} />
              {sttBusy ? tr('running') : tr('transcribe')}
            </button>
            {!canStt && <span className="hint">{tr('sttNote')}</span>}
          </div>
          {sttError && <p className="error-text" style={{ marginTop: 12 }}>{sttError}</p>}
          {transcript && (
            <div style={{ marginTop: 16 }}>
              <strong>{tr('result')}</strong>
              <div className="msg-body" style={{ marginTop: 8, maxWidth: 'none' }}>{transcript}</div>
            </div>
          )}
        </form>
      )}
    </div>
  );
}

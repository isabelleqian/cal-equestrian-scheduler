import { useState } from 'react';
import { getGoogleScriptUrl, getRoster, setGoogleScriptUrl } from '../../lib/api';

export default function Settings() {
  const [url, setUrl] = useState(getGoogleScriptUrl);
  const [testing, setTesting] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setGoogleScriptUrl(url.trim());
    setMsg({ ok: true, text: 'Settings saved! The website is now configured to use this Google Sheet.' });
  };

  const testConnection = async () => {
    setTesting(true);
    setMsg(null);
    try {
      const roster = await getRoster();
      setMsg({
        ok: true,
        text: `Connected successfully! Found ${roster.length} member(s) in your Google Sheet.`,
      });
    } catch (err) {
      setMsg({
        ok: false,
        text: `Connection failed: ${(err as Error).message}. Make sure your Apps Script Web App is deployed with "Who has access: Anyone".`,
      });
    }
    setTesting(false);
  };

  return (
    <div className="card">
      <h2>Google Sheets Database Connection</h2>
      <p className="muted">
        Connect your scheduler website directly to your club's Google Sheet. This backend never pauses and is completely
        free forever.
      </p>

      {getGoogleScriptUrl() ? (
        <div className="notice ok">
          Connected to Google Sheets: <code>{getGoogleScriptUrl()}</code>
        </div>
      ) : (
        <div className="notice warn">
          Currently running in <b>Browser Local Mode</b>. Data is saved in this browser only. To sync across all team
          members, follow the 2-minute setup instructions below and paste your Web App URL here.
        </div>
      )}

      <form onSubmit={save} className="stack" style={{ marginTop: '1rem' }}>
        <label>
          Google Apps Script Web App URL
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://script.google.com/macros/s/.../exec"
            style={{ width: '100%', fontFamily: 'monospace', fontSize: '0.9rem' }}
          />
        </label>
        <div className="toolbar">
          <button type="submit" className="btn primary">
            Save URL
          </button>
          <button type="button" className="btn" onClick={testConnection} disabled={testing || !url.trim()}>
            {testing ? 'Testing...' : 'Test Connection'}
          </button>
          {url && (
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                setUrl('');
                setGoogleScriptUrl('');
                setMsg({ ok: true, text: 'Disconnected. App returned to local browser mode.' });
              }}
            >
              Disconnect
            </button>
          )}
        </div>
      </form>

      {msg && <div className={`notice ${msg.ok ? 'ok' : 'err'}`} style={{ marginTop: '1rem' }}>{msg.text}</div>}

      <hr style={{ margin: '2rem 0', borderColor: 'var(--border)' }} />

      <h3>2-Minute Setup Instructions for New Officers</h3>
      <ol style={{ paddingLeft: '1.2rem', lineHeight: '1.6' }}>
        <li>
          Open <a href="https://sheets.new" target="_blank" rel="noreferrer">Google Sheets</a> in your Google account and
          name it <b>Cal Equestrian Lesson Scheduler</b>.
        </li>
        <li>
          In the Google Sheets top menu, click <b>Extensions</b> → <b>Apps Script</b>.
        </li>
        <li>
          Paste the code from <code>google-apps-script/Code.gs</code> in the repository into the Apps Script editor and save.
        </li>
        <li>
          Click <b>Deploy</b> (top right) → <b>New deployment</b>.
        </li>
        <li>
          Select type <b>Web app</b>. Set <i>Execute as</i>: <b>Me</b>, and <i>Who has access</i>: <b>Anyone</b>. Click <b>Deploy</b>.
        </li>
        <li>
          Copy the generated <b>Web app URL</b> (ends in <code>/exec</code>) and paste it in the box above!
        </li>
      </ol>
    </div>
  );
}

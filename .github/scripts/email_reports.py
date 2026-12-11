"""Email new progress reports. Run by .github/workflows/email-reports.yml.

A submit saves  <Subject>/answers/<exercise>/<file>.json  plus a report next to it
(.html for Social Studies, .txt for the other subjects). The .json is written last, so
each new .json = one finished submit = one email. Chapter reports saved to
<Subject>/reports/*.html are emailed too.
Set DRY_RUN=<folder> to write the emails as .eml files instead of sending them.
"""
import html, json, os, re, smtplib, ssl, subprocess, sys
from email.message import EmailMessage
from pathlib import Path

COLORS = {'Science': '#1f9d63', 'ELA': '#2f6fed', 'Math': '#d9822b', 'Social-Study': '#6a4c93',
          'Writing': '#c2185b', 'Geography': '#0077b6'}
NAMES = {'Social-Study': 'Social Studies'}
E = html.escape


def git(*a):
    return subprocess.run(['git', *a], capture_output=True, text=True).stdout


def new_files():
    if os.environ.get('EVENT') == 'workflow_dispatch':           # test run: newest report in the repo
        allf = [f for f in git('ls-files').splitlines() if is_report(f)]
        allf.sort(key=lambda f: git('log', '-1', '--format=%ct', '--', f).strip() or '0', reverse=True)
        return allf[:1]
    before, after = os.environ.get('BEFORE', ''), os.environ.get('AFTER', 'HEAD')
    if not before or set(before) == {'0'} or subprocess.run(['git', 'cat-file', '-e', before]).returncode:
        before = after + '~1'
    return [f for f in git('diff', '--name-only', '--diff-filter=A', before, after).splitlines() if is_report(f)]


def is_report(f):
    return (re.search(r'(^|/)answers/.+\.json$', f) is not None) or (re.search(r'(^|/)reports/.+\.html$', f) is not None)


def subject_of(path):
    top = path.split('/')[0]
    return top if top in COLORS else (path.split('/answers/')[0].split('/')[-1] or 'Hub')


def pages_url(path):
    owner, repo = (os.environ.get('REPO') or 'kacharo/8thGrade').split('/')
    return f'https://{owner.lower()}.github.io/{repo}/' + '/'.join(path.split('/'))


def tile(label, value, color='#222'):
    return (f'<td style="background:#fff;border-radius:12px;padding:10px 12px;border:1px solid #e6e6e6">'
            f'<div style="font-size:12px;color:#666">{E(label)}</div><div style="font-size:20px;font-weight:800;color:{color}">{E(value)}</div></td>')


def pct_color(p):
    return '#2b9348' if p >= 90 else '#7cb518' if p >= 75 else '#e9a23b' if p >= 60 else '#d62828'


def text_report_html(subj, data, txt, path):
    """HTML email for subjects that save a plain-text report."""
    col = COLORS.get(subj, '#1f7a5c')
    pct = data.get('percent') or 0
    left = data.get('leftPage') or {}
    tiles = [tile('Score', f"{pct}%", pct_color(pct)),
             tile('Points', f"{data.get('points', '?')} of {data.get('outOf', '?')}")]
    if data.get('timeSpent'):
        tiles.append(tile('Time spent', data['timeSpent']))
    if left:
        tiles.append(tile('Left the page', f"{left.get('times', 0)} times"))
    when = (data.get('when') or '')[:16].replace('T', ' ')
    return f'''<!DOCTYPE html><html><head><meta charset="utf-8"></head>
<body style="margin:0;background:#f6f7fb;font-family:Segoe UI,Verdana,Arial,sans-serif;color:#222">
<div style="max-width:760px;margin:0 auto;padding:16px">
<div style="background:{col};color:#fff;border-radius:16px;padding:16px 18px">
<div style="font-size:12px;letter-spacing:.06em;text-transform:uppercase;opacity:.9">Progress report • {E(NAMES.get(subj, subj))}</div>
<div style="font-size:24px;font-weight:800;margin:4px 0">{E(data.get('exercise') or Path(path).parent.name)}</div>
<div>👤 {E(data.get('name') or '—')} &nbsp;•&nbsp; 📅 {E(when)} (UTC)</div></div>
<table role="presentation" cellspacing="8" style="width:100%;margin:8px -8px"><tr>{''.join(tiles)}</tr></table>
<div style="background:#fff;border-radius:14px;padding:14px 16px;border:1px solid #e6e6e6">
<div style="font-size:18px;font-weight:800;margin-bottom:8px">📝 Her answers</div>
<pre style="white-space:pre-wrap;word-wrap:break-word;font-family:Consolas,Menlo,monospace;font-size:14px;line-height:1.45;margin:0">{E(txt)}</pre></div>
<p style="font-size:13px;color:#777">Saved in the repository at {E(path)}</p></div></body></html>'''


def build(path):
    p = Path(path)
    subj = subject_of(path)
    nice = NAMES.get(subj, subj)
    if p.suffix == '.html':                                  # chapter report
        body = p.read_text(encoding='utf-8')
        t = re.search(r'<title>(.*?)</title>', body, re.S)
        return f"📊 {nice}: {html.unescape(t.group(1)) if t else p.stem}", body, [p], path
    data = json.loads(p.read_text(encoding='utf-8'))
    name = data.get('name') or 'Student'
    pct = data.get('pct', data.get('percent'))
    title = data.get('title') or data.get('exercise') or p.parent.name
    subject = f"📚 {nice}: {title} — {name} {'' if pct is None else str(pct) + '%'}".strip()
    h, t = p.with_suffix('.html'), p.with_suffix('.txt')
    if h.exists():
        return subject, h.read_text(encoding='utf-8'), [h], str(h)
    txt = t.read_text(encoding='utf-8') if t.exists() else json.dumps(data, indent=1)
    return subject, text_report_html(subj, data, txt, str(t if t.exists() else p)), [t] if t.exists() else [p], str(t)


def main():
    files = new_files()
    print('New reports:', files or 'none')
    if not files:
        return
    user, pw = os.environ.get('MAIL_USERNAME', '').strip(), os.environ.get('MAIL_PASSWORD', '').strip()
    to = [x.strip() for x in (os.environ.get('MAIL_TO') or user).split(',') if x.strip()]
    dry = os.environ.get('DRY_RUN')
    if not dry and not (user and pw and to):
        print('::warning::Email is not set up yet. Add the MAIL_USERNAME and MAIL_PASSWORD secrets (see email-reports.yml).')
        return
    msgs = []
    for f in files:
        try:
            subject, body, attach, link_path = build(f)
        except Exception as ex:                              # one bad file must not stop the others
            print(f'::warning::Could not read {f}: {ex}')
            continue
        m = EmailMessage()
        m['Subject'], m['From'], m['To'] = subject, user or 'reports@example.com', ', '.join(to) or 'you@example.com'
        m.set_content(f'{subject}\n\nOpen the attached file, or view it online:\n{pages_url(link_path)}\n')
        m.add_alternative(body, subtype='html')
        for a in attach:
            m.add_attachment(a.read_bytes(), maintype='text', subtype='html' if a.suffix == '.html' else 'plain', filename=a.name)
        msgs.append(m)
    if dry:
        Path(dry).mkdir(parents=True, exist_ok=True)
        for i, m in enumerate(msgs):
            Path(dry, f'{i}.eml').write_bytes(bytes(m))
        print(f'Wrote {len(msgs)} email(s) to {dry}')
        return
    host = os.environ.get('MAIL_SERVER') or 'smtp.gmail.com'
    port = int(os.environ.get('MAIL_PORT') or 465)
    with smtplib.SMTP_SSL(host, port, context=ssl.create_default_context()) as s:
        s.login(user, pw)
        for m in msgs:
            s.send_message(m)
            print('Sent:', m['Subject'])


if __name__ == '__main__':
    try:
        main()
    except smtplib.SMTPAuthenticationError:
        sys.exit('::error::The email login was refused. Check MAIL_USERNAME and that MAIL_PASSWORD is a Gmail app password.')

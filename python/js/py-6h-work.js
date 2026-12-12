// Stage 6 (continued) — Python at work: build and send email reports (email + smtplib), tested safely.
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'email-reports', stage: 'work', e: '📧', level: 2,
      title: 'Email reports: EmailMessage and smtplib',
      one: 'Your script made the report — now <b>send</b> it. <code>EmailMessage</code> builds the email (subject, text, HTML, attachments) and <code>smtplib</code> hands it to your company mail server. And you can test all of it <b>without sending a single real email</b>.',
      why: 'The last step of most office scripts is “and mail it to the team”. Doing that by hand every Monday is exactly the boring, forgettable job a script should do — but a bug here goes straight into people’s inboxes, so you must know how to test it safely first.',
      remember: 'Build with <code>EmailMessage()</code>: set <code>msg["To"]</code> and <code>msg["Subject"]</code>, then <code>set_content</code>, <code>add_alternative</code> (HTML) and <code>add_attachment</code>. Send with <code>smtplib.SMTP</code>, <code>starttls()</code>, <code>login</code> and <code>send_message</code>. Passwords come from environment variables, and every script gets a <b>dry run</b>.',
      analogy: { e: '📮', t: '<code>EmailMessage</code> is writing the letter and putting it in an envelope with the address on it. <code>smtplib</code> is walking to the post office (the SMTP server) and handing it over. You can check the envelope as many times as you like before you walk to the post office.' },
      sections: [
        { h: 'Build a simple email', p: 'An <code>EmailMessage</code> works like a dict for its headers: <code>msg["To"] = ...</code>. Several people go in <b>one</b> header, separated by commas. <code>set_content(text)</code> gives the body. Building a message sends <b>nothing</b> — it is just a Python object you can print and check.',
          code: R`
from email.message import EmailMessage

msg = EmailMessage()
msg["From"] = "reports@example.com"
msg["To"] = "asha@example.com, ravi@example.com"
msg["Subject"] = "Weekly sales: 181.50"
msg.set_content("Hi team,\n\nRevenue this week: 181.50.\n\nThanks,\nThe report bot")

print(msg["Subject"])
print(msg.get_content_type())
print(msg.get_content().splitlines()[2])
print(len(msg["To"].split(",")), "recipients")`, out: "Weekly sales: 181.50\ntext/plain\nRevenue this week: 181.50.\n2 recipients" },
        { h: 'HTML body and an attachment', p: 'Always set the plain text first, then <code>add_alternative(html, subtype="html")</code>: simple mail apps show the text, the rest show the HTML. <code>add_attachment(bytes, maintype, subtype, filename=...)</code> attaches a file — here a CSV made in memory with <code>io.StringIO</code>, so nothing is written to disk. <code>msg.walk()</code> shows every part Python built.',
          code: R`
import csv, io
from email.message import EmailMessage

rows = [("Region", "Revenue"), ("North", 90.0), ("West", 60.0), ("South", 31.5)]

# the CSV file is made in memory, never saved to disk
buf = io.StringIO()
csv.writer(buf).writerows(rows)
data = buf.getvalue().encode("utf-8")

table = "".join(f"<tr><td>{r}</td><td>{v:.2f}</td></tr>" for r, v in rows[1:])

msg = EmailMessage()
msg["From"] = "reports@example.com"
msg["To"] = "team@example.com"
msg["Subject"] = "Weekly sales"
msg.set_content("Revenue by region is in the attached CSV.")              # plain text
msg.add_alternative(f"<p>Revenue by region:</p><table>{table}</table>", subtype="html")
msg.add_attachment(data, maintype="text", subtype="csv", filename="sales.csv")

for part in msg.walk():
    print(part.get_content_type(), part.get_filename())
print(len(data), "bytes attached")`, out: "multipart/mixed None\nmultipart/alternative None\ntext/plain None\ntext/html None\ntext/csv sales.csv\n51 bytes attached",
          tip: 'For a file on disk: <code>data = Path("summary.xlsx").read_bytes()</code>, then <code>maintype="application"</code>, <code>subtype="vnd.openxmlformats-officedocument.spreadsheetml.sheet"</code>. Not sure of the type? <code>mimetypes.guess_type("summary.xlsx")</code> tells you.' },
        { h: 'Playground: what Python builds', p: 'Switch the HTML version, the attachment, a Cc and a second recipient on and off, and watch the <b>MIME tree</b> change: the boxes inside the email that your mail app unpacks. Every combination was checked in real Python.',
          widget: 'mailbuild' },
        { h: 'Send it through the mail server', p: 'This is the real thing, so it is <b>not runnable here</b> (the browser cannot open mail connections). <code>SMTP(host, 587)</code> connects, <code>starttls()</code> switches on encryption, <code>login</code> signs in and <code>send_message</code> sends. The user and password come from <b>environment variables</b> — never write a password in a script. Ask IT for the server name; many companies use an app password or a special “relay” account for scripts.',
          code: R`
import os, smtplib
from email.message import EmailMessage

msg = EmailMessage()
msg["From"] = os.environ["SMTP_USER"]
msg["To"] = "team@example.com"
msg["Subject"] = "Weekly sales"
msg.set_content("Revenue this week: 181.50")

host = os.environ.get("SMTP_HOST", "smtp.office365.com")
with smtplib.SMTP(host, 587, timeout=30) as smtp:
    smtp.starttls()                 # encrypt the connection BEFORE the password goes over it
    smtp.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
    smtp.send_message(msg)          # reads To, Cc and Bcc from the message itself
print("sent to", msg["To"])`, norun: true,
          tip: 'Want to see real SMTP traffic on your own computer without sending anything? Run <code>python -m pip install aiosmtpd</code>, then <code>python -m aiosmtpd -n -l localhost:8025</code> in a second terminal, and connect your script to <code>SMTP("localhost", 8025)</code> (no <code>starttls</code>/<code>login</code>). The server just prints every email it receives.' },
        { h: 'Test it without sending: a fake server and a dry run', p: 'Pass the SMTP class <b>into</b> your function. In real use you pass <code>smtplib.SMTP</code>; in a test you pass a small fake class that only remembers what was “sent”. And add a <code>dry_run</code> switch that prints what would happen — run with it first, every time you change the script.',
          code: R`
from email.message import EmailMessage

class FakeSMTP:
    """Looks like smtplib.SMTP from the outside, but only remembers what was 'sent'."""
    sent = []
    def __init__(self, host, port, timeout=30):
        self.host = host
    def __enter__(self):
        return self
    def __exit__(self, *exc):
        return False
    def starttls(self):
        pass
    def login(self, user, password):
        pass
    def send_message(self, msg):
        FakeSMTP.sent.append(msg)

def send_report(msg, smtp_class, dry_run=False):
    if dry_run:
        print(f"DRY RUN — would send '{msg['Subject']}' to {msg['To']}")
        return False
    with smtp_class("smtp.example.com", 587, timeout=30) as smtp:
        smtp.starttls()
        smtp.login("bot@example.com", "secret-from-env")
        smtp.send_message(msg)
    return True

msg = EmailMessage()
msg["From"], msg["To"], msg["Subject"] = "bot@example.com", "team@example.com", "Weekly sales"
msg.set_content("See attached.")

send_report(msg, FakeSMTP, dry_run=True)
print(send_report(msg, FakeSMTP))
print(len(FakeSMTP.sent), FakeSMTP.sent[0]["To"])`, out: "DRY RUN \u2014 would send 'Weekly sales' to team@example.com\nTrue\n1 team@example.com" },
      ],
      gotchas: [
        'Never put the password in the script (or in git). Read it with <code>os.environ["SMTP_PASSWORD"]</code> — see the config lesson.',
        'Call <code>starttls()</code> <b>before</b> <code>login</code>, or the password travels without encryption (most servers refuse it). Port 465 uses <code>smtplib.SMTP_SSL</code> instead, with no <code>starttls</code>.',
        'Gmail and Microsoft 365 usually block a normal password from scripts: you need an <b>app password</b> or a relay account from IT.',
        'Set the plain text with <code>set_content</code> <b>first</b>, then <code>add_alternative</code> for HTML. The other order makes a message some mail apps show badly.',
        'A loop that sends one email per row can send 500 emails in a second. Test with <code>dry_run=True</code> and your own address before the real list.',
        'Setting <code>msg["To"] = ...</code> a second time does <b>not</b> replace it: Python raises <code>ValueError: There may be at most 1 To headers</code>. To change it, use <code>msg.replace_header("To", ...)</code> (or <code>del msg["To"]</code> first).',
      ],
      tryit: [
        { task: 'Build a reminder email to <code>asha@example.com</code> with a <b>Cc</b> to <code>manager@example.com</code> and the subject <code>Invoice INV-002 is 29 days late</code>. Print the Cc and the subject.', hint: 'Cc is just another header: <code>msg["Cc"] = "..."</code>.', sol: "from email.message import EmailMessage\n\nmsg = EmailMessage()\nmsg[\"From\"] = \"bot@example.com\"\nmsg[\"To\"] = \"asha@example.com\"\nmsg[\"Cc\"] = \"manager@example.com\"\nmsg[\"Subject\"] = \"Invoice INV-002 is 29 days late\"\nmsg.set_content(\"Hello Asha,\\n\\nInvoice INV-002 (450.50) is 29 days late.\")\nprint(msg[\"Cc\"], \"|\", msg[\"Subject\"])" },
        { task: 'Attach the bytes <code>b"North,90.0\\n"</code> as <code>north.csv</code>. Print the message type and the list of attachment file names.', hint: '<code>add_attachment(data, maintype="text", subtype="csv", filename="north.csv")</code>; <code>msg.iter_attachments()</code> gives only the attachments.', sol: "from email.message import EmailMessage\n\nmsg = EmailMessage()\nmsg[\"Subject\"] = \"Report\"\nmsg.set_content(\"See the file.\")\nmsg.add_attachment(b\"North,90.0\\n\", maintype=\"text\", subtype=\"csv\", filename=\"north.csv\")\nprint(msg.get_content_type())\nprint([part.get_filename() for part in msg.iter_attachments()])" },
      ],
      quiz: [
        { q: 'Where should the SMTP password come from?', opts: ['An environment variable (or a secrets store)', 'A string at the top of the script', 'A comment in the script', 'The email subject'], a: 0, why: 'Scripts get copied, shared and committed. Secrets stay outside the code.' },
        { q: 'You add an attachment to a plain-text message. What is <code>msg.get_content_type()</code> now?', opts: ['<code>multipart/mixed</code>', '<code>text/plain</code>', '<code>multipart/alternative</code>', '<code>text/csv</code>'], a: 0, why: 'A message with a body and a file is a “mixed” box holding both parts.' },
        { q: 'Why call <code>starttls()</code> before <code>login()</code>?', opts: ['So the password is sent over an encrypted connection', 'To make the email arrive faster', 'To attach files', 'It is only needed for HTML emails'], a: 0, why: 'starttls switches the connection to TLS; after that, login and the message are encrypted.' },
        { q: 'What is the best first run of a new email script?', opts: ['A dry run that prints who would get what', 'Send to the whole team and ask if it looks OK', 'Send to the manager only', 'Run it without a subject'], a: 0, why: 'A dry run (and then a test to yourself) catches mistakes before anyone else sees them.' },
        { q: 'How do you send the same message to two people?', opts: ['One header: <code>msg["To"] = "a@x.com, b@x.com"</code>', 'Two <code>EmailMessage</code> objects are required', '<code>msg["To"] = ["a@x.com", "b@x.com"]</code> is the only way', 'Call <code>send_message</code> once per letter of the address'], a: 0, why: 'Addresses in one header are separated by commas; send_message sends to all of them (and to Cc and Bcc).' },
      ],
      keywords: ['email', 'EmailMessage', 'smtplib', 'SMTP', 'starttls', 'login', 'send_message', 'set_content', 'add_alternative', 'add_attachment', 'HTML email', 'attachment', 'MIME', 'multipart', 'Cc', 'Bcc', 'app password', 'dry run', 'fake', 'aiosmtpd'],
      docs: [['email: examples', 'https://docs.python.org/3/library/email.examples.html'], ['email.message.EmailMessage', 'https://docs.python.org/3/library/email.message.html'], ['smtplib', 'https://docs.python.org/3/library/smtplib.html']],
      related: ['excel', 'config', 'csv-reports', 'testing'],
    },
  ]);
})(window.SD);

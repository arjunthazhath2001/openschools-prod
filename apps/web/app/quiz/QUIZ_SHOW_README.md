# Quiz Show — How It Works

---

## The Three Screens

Every live show involves three browser windows open at the same time.

```
┌─────────────────┐   ┌─────────────────┐   ┌─────────────────┐
│   Stream Widget  │   │  Contestant LEFT │   │ Contestant RIGHT │
│  /quiz/[id]     │   │ /quiz/[id]/      │   │ /quiz/[id]/      │
│                 │   │   contestant     │   │   contestant     │
│ (OBS overlay /  │   │                 │   │                 │
│  host's screen) │   │ (on phone/tablet│   │ (on phone/tablet│
│                 │   │  of contestant) │   │  of contestant) │
└─────────────────┘   └─────────────────┘   └─────────────────┘
```

The **Host Panel** (`/quiz/[id]/host`) is a separate admin-only page used to manage questions and mark answers. It does not appear on screen during the show.

---

## Database Tables (ERD)

Four tables. Each one links to the next.

```
quiz_shows
│  id           – unique show ID
│  title        – name of the show
│  status       – LOBBY → ACTIVE → FINISHED
│  host_token   – secret token for the host
│  created_at
│
├──► quiz_contestants  (one show has many contestants)
│       id
│       show_id        – which show this contestant belongs to
│       name           – display name (e.g. "Arjun")
│       username       – login username
│       password_hash  – bcrypt-hashed password
│       plain_password – stored in plain text for the host to share via WhatsApp
│       side           – LEFT or RIGHT
│       score          – current score (incremented on correct answer)
│       session_token  – random UUID issued on login, used to identify the socket
│
├──► quiz_questions    (one show has many questions)
│       id
│       show_id
│       order_index    – 0-based display order (Q1, Q2, Q3…)
│       genre          – e.g. CURRENT_AFFAIRS, SCIENCE
│       question_text  – the question (max 20 words)
│       options        – JSON array of 4 single-word options ["USA","Israel","Saudi","Jordan"]
│       correct_index  – 0-based index of the correct option
│       status         – PENDING → ACTIVE → BUZZED → REVEALED
│       activated_at   – exact timestamp when the question went live (used to sync timers)
│       image_url      – optional Wikipedia image URL
│
└──► quiz_buzzes       (one question can have many buzz attempts)
        id
        question_id    – which question was buzzed
        contestant_id  – who buzzed
        server_ts      – when the server received the buzz
        delta_ms       – milliseconds since question was activated (reaction time)
        is_winner      – true for the first buzz only
        is_correct     – null until host marks it, then true/false
```

**Status flows in plain English:**

```
Show:     LOBBY ──(host presses spacebar)──► ACTIVE ──(host ends show)──► FINISHED

Question: PENDING ──(activated)──► ACTIVE ──(someone buzzes)──► BUZZED ──(host reveals answer)──► REVEALED
                                                  │
                                          (host marks wrong)
                                                  │
                                             back to ACTIVE
                                          (second chance opens)
```

---

## How a Show Runs — Step by Step

### Before the Show

1. Host opens the **Host Panel** and generates questions using Claude AI.
2. Host adds two contestants (name, username, password, LEFT/RIGHT side).
3. Host shares the contestant login URL + credentials via WhatsApp.
4. Contestants open `/quiz/[id]/contestant` on their phones and log in.
5. Everyone sees the **cover image** (curtain). Nobody sees any questions yet.

---

### Starting the Show

```
HOST (stream widget)          SERVER                    CONTESTANTS
      │                          │                           │
      │── presses SPACEBAR ──────►│                           │
      │                          │── cover_reveal ──────────►│ (cover slides up)
      │                          │                           │
      │── HTTP POST /activate ──►│                           │
      │   (first question)       │── question_active ───────►│ (Q1 appears)
      │                          │   (with activated_at)     │ (timer starts)
      │◄── timer starts at 15s ──┤                           │◄── timer starts
      │   (stream widget)        │                           │    (from activated_at)
```

**Key point:** `activated_at` is the server timestamp of when the question went live. Both the stream widget and contestant panels use this same timestamp to start their timers. So even if one panel loads 2 seconds later, it calculates the correct remaining time.

---

### Buzzer Round

```
CONTESTANT                    SERVER                    ALL PANELS
      │                          │                           │
      │── buzz (questionId) ─────►│                           │
      │                          │ (records in quiz_buzzes)  │
      │                          │ (marks question BUZZED)   │
      │◄── buzz_ack (winner/not) ─┤                           │
      │                          │── buzz_winner ───────────►│ (all screens turn ORANGE)
      │                          │   (side, name, delta_ms)  │ (timer stops)
```

Only the **first** buzz wins. If the other contestant also presses the buzzer, they get `is_winner: false` and the button shows "LOCKED".

---

### Host Marks the Answer

```
HOST PANEL                    SERVER                    ALL PANELS
      │                          │                           │
      │── clicks ✓ Correct ──────►│                           │
      │   POST /buzzes/:id/result │── answer_result ─────────►│ (all screens turn GREEN)
      │                          │   (result: "correct")     │ (correct sound plays)
      │                          │── scores_update ─────────►│ (score increments)
      │                          │                           │
─────────────────────────────────────────────────────────────────────────────
      │── clicks ✗ Wrong ────────►│                           │
      │                          │── answer_result ─────────►│ (all screens turn RED)
      │                          │   (result: "wrong")       │ (wrong sound plays)
      │                          │── scores_update ─────────►│ (no score change)
      │                          │── question_active ───────►│ (timer restarts)
      │                          │   (question reset,        │ (buzz unlocked for
      │                          │    new activated_at)      │  other contestant)
```

---

### Moving to the Next Question

```
HOST (stream widget)          SERVER                    ALL PANELS
      │                          │                           │
      │── presses → (arrow key) ─►│                           │
      │   HTTP POST /activate     │── question_active ───────►│ (Q2 appears)
      │   (next question)         │   (new activated_at)      │ (timer resets to 15s)
```

---

## What Happens When a Contestant Reconnects

If a contestant's phone drops and reconnects mid-show:

```
CONTESTANT                    SERVER
      │                          │
      │── join_show (token) ──────►│
      │                          │ checks: has host pressed spacebar this session?
      │                          │ YES → sends cover_reveal + current question
      │◄── cover_reveal ──────────┤
      │◄── question_active ───────┤ (with original activated_at)
      │                          │
      │ calculates:               │
      │ elapsed = now - activated_at
      │ remaining = 15 - elapsed  │
      │ → timer shows correct time│
```

---

## Color States

All three screens change color together in response to server events.

| Event received | Color | Meaning |
|---|---|---|
| `question_active` | **Blue** | Normal, timer running |
| `buzz_winner` | **Orange** | Someone buzzed, waiting for answer |
| `answer_result: correct` | **Green** | Correct answer |
| `answer_result: wrong` | **Red** | Wrong answer (2 seconds, then resets) |
| `question_revealed` | **Green** | Host revealed the answer |

---

## Socket Events Reference

**Client → Server**

| Event | Who sends it | What it does |
|---|---|---|
| `join_show` | Everyone (on connect) | Joins the show's socket room |
| `cover_reveal` | Host (stream widget) | Removes cover for all, starts the show |
| `buzz` | Contestant | Attempts to buzz in |

**Server → Client**

| Event | Who receives it | What happens |
|---|---|---|
| `cover_reveal` | All in room | Cover image slides up |
| `question_active` | All in room | Question appears, timer starts |
| `buzz_winner` | All in room | All screens turn orange, timer stops |
| `answer_result` | All in room | All screens turn green or red |
| `scores_update` | All in room | Score numbers update |
| `question_revealed` | All in room | Correct answer highlighted in green |
| `show_ended` | All in room | Final scores screen shown |

---

## Page Routes

| URL | Who uses it | What it is |
|---|---|---|
| `/quiz` | Admin only | Dashboard — list of all shows |
| `/quiz/[id]` | Host (on projector / OBS) | Stream widget — the broadcast overlay |
| `/quiz/[id]/host` | Admin only | Host panel — manage questions, mark answers |
| `/quiz/[id]/contestant` | Contestants (on phone) | Contestant view — shows question + buzz button |

---

## Security Rules

- Only the **Host Panel** (no contestant session) can emit `cover_reveal`.
- Only **authenticated contestants** (valid session token) can emit `buzz`.
- Only the **server** knows `correct_index`. Contestants never receive it until the question is revealed.
- The host marks answers **correct/wrong** manually — they hear the verbal answer and click.

---

## Why `activated_at` Matters

This single timestamp is the heartbeat of the entire timer system.

```
Server sets activated_at = NOW()  ←── when question goes ACTIVE

Stream widget  →  starts 15-second countdown (from its own clock)
Contestant     →  calculates: remaining = 15 - (NOW - activated_at)
                  → joins at the correct point even if they connected later
```

Without `activated_at`, a contestant who connects 5 seconds into a question would see 15 seconds on their timer while everyone else sees 10 — unfair advantage.

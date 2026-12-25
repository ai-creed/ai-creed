---
slug: why-i-have-codex-review-what-claude-builds
title: Why I have Codex review what Claude builds
excerpt:
    In at least 26 of 34 runs, Codex found a defect that fresh Claude reviewers hadn't reported.
    The extra review costs more, but it makes the result easier for me to trust.
published: true
publishedAt: 2026-12-26T00:49:47+07:00
emphasis: review
---

At work, we used to have one vendor's agent write the code and then run a fresh review of its own work. After that, a
person reviewed the PR as the final gate. It usually came back with findings.

Then we added a review by a second vendor and told it to review the way a human would. We wanted to take some load off
the person at the end. It found much the same things that person would have found.

We changed the vendor and the instructions at the same time, so I can't say which one helped. But it's where I got the
idea for [ai-whisper](https://github.com/ai-creed/ai-whisper), a tool I built to let two coding agents work together.
In most of my runs, Claude writes the code and Codex reviews it.

That costs more than using one vendor. This month I went back through my runs to see what I was getting for it.

## What changes when I'm not watching?

ai-whisper can build an approved spec in the background while I work on something else. Nobody is at the terminals, so
whatever the last review accepts is what I get.

If I want to leave the agents alone for hours, I need that last review to be good. The agent that wrote the code can't
approve it. The reviewer keeps sending findings back until they're fixed, or the run stops and asks for me.

I'm still the final gate. When the branch is ready, I review it, test it by hand and merge it. By then I can also see
what the reviewer found and how it was fixed, which makes it easier to trust the result.

## Who should do the review?

The cheapest option is to let the agent check its own work. But then it's grading its own homework.

A fresh reviewer from the same vendor is better. It didn't write the code, so it has no reason to defend it, and I'd
still only need one subscription. It may have the same blind spots as the writer though.

A model from another vendor was trained differently, so I'd expect its blind spots to be different too. I pay for that
with a second subscription, more tokens and longer runs.

I decided against using a whole group of agents. With two, I always know who wrote the code and who approved it.

## What I picked

ai-whisper has paired Codex and Claude since the first design in April. Codex would do the research, planning and
review, and Claude would write the code.

In June I added fresh Claude reviewers as an extra layer. Today they review each task as it's finished, and then one
more reviews the whole branch against the spec. Codex comes after that. The run can't finish until Codex approves or I
step in.

It was a bet. When I planned an eval in August, the design doc called the claim that a pair beats a single agent
"unmeasured".

## What Codex still found

I went back through 82 runs from December. Of those, 64 finished with Claude writing the code and Codex reviewing it.
In 34 of those, I could verify that fresh Claude reviewers had checked the whole branch against the spec before
Codex reviewed the code. Those are the 34 I counted.

**In at least 26 of the 34 runs, Codex's first code review turned up a real defect the Claude reviewers hadn't
reported.**

To get that number, I had one Claude session and one Codex session go through the archive separately. Those 26 are the
runs they agreed on. I then checked five of them myself, picked at random. All five defects were real, new and worth
fixing. (For "new", I went by the closest thing a Claude reviewer had said. I didn't read every review.)

I also had the Claude session try a stricter definition of "new". It left out cases where a Claude reviewer had seen the
behaviour and accepted it, or had already found a similar bug in a neighbouring code path. That still left 22 of the 34
runs.

In one of those runs, ai-whisper was working on itself. I was rebuilding the step where fresh Claude agents review
Claude's code. It has a script that takes a plan file and writes out the part for one task. If you asked for a task that
didn't exist and gave the plan as the output file, the script deleted your plan while cleaning up.

By then, Claude reviewers had made 14 passes across the branch, including reviews of individual tasks and fixes.
None had reported this bug. Codex ran the script against a copy of a plan and the copy was gone. Claude
[fixed it](https://github.com/ai-creed/ai-whisper/commit/ad7379348ed274b9ec41d4b9186b75032cb61ede) the same morning.

The fix wasn't complete though. In the next round, Codex showed that the script could still overwrite a spec it
couldn't read. That needed [a second fix](https://github.com/ai-creed/ai-whisper/commit/38376bd072d458beab80a10ed9b35c5a3dbc804c).

## Does that make Codex the better reviewer?

I don't think so. Claude wrote the code in all 34 runs, so I only saw one side of it. In another run this month, Codex
wrote the code and Claude found a bug that 17,632 passing unit tests had missed.

Codex missed things too. 32 of the 34 runs needed a second Codex review, and in 9 of those a later round found a defect
that had been there the first time. The other two runs passed on the first try.

Most of what Codex found wasn't severe. Only 9 of the 34 runs had a new defect rated high severity. And 38 of the 133
confirmed defects from Codex's first reviews were already known. Claude had flagged them earlier but left them open or
only partly fixed them.

In about half of the 34 runs, a fix for something Codex found introduced another defect. That's why I want the fixes
reviewed too.

(Both sessions counted the 26. Most of the other counts in this section come only from the Claude one, so they're
softer.)

## What it costs

I pay for a Codex subscription on top of Claude, and so far I'm happy with it. The waiting doesn't bother me. I usually
spend that time on something else, like shaping the spec for the next run.

Codex's first review took about 11 minutes (the median), and a typical run had three reviews. I didn't measure the
tokens or the time spent on fixes.

For small tasks, I don't think it's worth it. In October I ran an eval with 15 small tasks, two tries each. Claude alone
[passed 30 of 30](https://github.com/ai-creed/ai-whisper/blob/master/eval/results/2026-10/report.md). Claude with Codex
[passed 25 of 30](https://github.com/ai-creed/ai-whisper/blob/master/eval/results/2026-10-sub/report.md). In all five
failures, the run had stopped to ask for a human.

The pair also took 378 seconds on average, compared with 31 for Claude alone. It used about $1.87 of tokens per run at
API prices, compared with $0.12. (I ran the two sides as separate batches with different setups, on older models. The
eval also only checked if the task passed, not which defects were left.)

My December runs point the same way. Codex asked for changes in 2 of 17 quick tasks and in 29 of 30 runs that started
from a full spec. That second group is where I want the extra review.

## What I still don't know

I haven't tested how much of the benefit comes from switching vendors.

Codex had other advantages in these runs. It was told to try to make each requirement fail and to run the tests. It also
saw the code after Claude's last fixes, and it had already reviewed the spec or the plan. Any of those could explain
part of the result.

These are also my own projects (7 of them), run with a tool I built.

A fair test would give the same commit and the same prompt to Claude and to Codex. Someone would then grade the findings
without knowing which one they came from.

Would one more Claude review have caught the same things? Maybe. For the work I leave running while I'm doing
something else, I've seen enough to keep paying for the second subscription.

## Where I want to take it

Even a good code review can't tell me if the product behaves the way I expected. Today I find that out by testing it by
hand before I merge.

I'd like to add a final QA layer that does this check. That's what I think is missing before a run can be fully
autonomous. Until then I'm the last gate, and I'd like there to be less left for me to find.

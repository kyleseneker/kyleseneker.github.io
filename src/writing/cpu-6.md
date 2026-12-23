---
title: A syntax error on CPU 6
subtitle: I could crash my home server in under a minute, provided I didn’t give it too much work.
date: "2026-12-23"
---

At 3:44 one Saturday afternoon in November, my Proxmox host complained about a syntax error in `PVE/JSONSchema.pm` on its way down.

During a boot at 4:21, Perl found another one in `PVE/UPID.pm`. My VMs didn’t start. A little after six I could add `PVE/Storage/RBDPlugin.pm` to the list.

All three files matched their package checksums.

There were plenty of segfaults to go with the syntax errors. I went back through thirteen boots and shutdowns and found trouble in seven of them. The crashes were scattered across `qm`, `pvedaemon`, `pveproxy` and a handful of other processes. Whenever the log gave me a CPU number, though, it was either 6 or 7.

This is the box in my closet that runs all three nodes of my Kubernetes cluster. It’s a Minisforum MS-01 with an i9-13900H. On that machine, logical CPUs 6 and 7 are the two threads on physical core 12.

I took both threads out of the scheduler’s rotation. Seven more boots and shutdowns went by without incident. I put them back in and `pveproxy` segfaulted on two shutdowns, both times on CPU 6.

## Too much of a stress test

I’d also run the whole processor flat out for 90 seconds without so much as a syntax error.

Core 12 is one of two cores on this chip that can boost to 5.4 GHz. With the whole chip busy, it stayed at or below 4.9. I’d been giving the other thirteen cores enough work to keep the one I cared about out of trouble.

I pinned a much smaller test to CPU 6. Each trip through the loop started Perl, loaded three Proxmox modules and exited.

| Limit | Elapsed | Failures |
| --- | --- | --- |
| 5.4 GHz | 53 sec | 52 of 147 |
| 5.2 GHz | 2 min | 0 of 259 |

I got 53 seconds into the first test before the kernel oopsed and I had to reboot.

I’m being particular about the word *limit* in that table. It’s tempting to look at 259 consecutive passes and conclude that core 12 works at 5.2 GHz. But the core throttled during those two minutes. It averaged 4.9 GHz and topped out at 5.1. I never got to test 5.2.

## Address 0x1

My favorite detail came from a `pveproxy` core dump. While cleaning up a scalar, `Perl_sv_clear` had tried to follow a reference to memory address `0x1`.

I suspect the 1 itself was fine. Perl stores flags alongside the value, and one of them, `SVf_ROK` (`0x800`), tells it the scalar holds a reference. If that one bit flipped, Perl could have mistaken an ordinary integer for a pointer.

That’s as far as I can take that theory. The dump tells me what was in memory when the process died. I’d need to know what was there a moment earlier.

The processor is soldered to the board. For now I’ve left the frequency cap in place and `isolcpus=6,7` on the kernel command line. I can spare two threads.

I keep coming back to how lucky I was to get a syntax error. For those three files I could look up the right answer for every byte. I can’t say that about much else I’ve asked that machine to do.

---

I kept [the test results and crash log](https://github.com/kyleseneker/homelab/blob/bdfc1b18d27fa76e40f13422c029901fe8570bde/docs/reference/hardware.md#L78-L98) with the rest of my hardware notes. You can [try flipping bit 11](/#log) in the lab.

---
title: "CDH and DLog are no longer straight-up homies"
description:
date: 2026-12-12
draft: false
---

Relax, Diffie-Hellman is not broken (yet); or at least we can pretend that it is not broken.

I don't know if this blog post needs to exist. The paper I am talking about here is already tiny and very accessible. It was such an enjoyable read that it made it to my very prestigious list of [papers I loved](/papers) (not accepting nominations). The author already does an amazing job at making the ideas clear. Maybe, this blog post is helpful to the set of people satisfying: (1) interested in cryptography, (2) know me, and (3) don't know Claudio Orlandi. Probably an empty set. But I have not written a full mathematical proof in a while (I blame AI), so this is a good exercise for me.

Okay enough yapping, let's talk about the paper: [Separating the Discrete Logarithm and Computational Diffie–Hellman Assumptions](https://eprint.iacr.org/2026/3098) by Claudio Orlandi.

**TLDR**: It is well known that DDH implies CDH implies DLog. We also know of groups where CDH holds but DDH doesn't. This paper constructs a group for which DLog holds but not CDH.

## Preliminaries

I am going to assume basic knowledge of group theory; the first couple of chapters of [this book](https://webapps.math.uci.edu/~ndonalds/math120a/notes.pdf) are a great resource for a quick refresher. We use additive notation of groups.

Throughout, $\lambda$ is the security parameter, and $p$ is chosen so that $\log_2 p = \Theta(\lambda)$.

We now describe the Computational Diffie-Hellman (CDH), Decisional Diffie-Hellman (DDH), and Discrete Log (DLog) assumptions.

{% assumption %}
**Assumption 1 (CDH)** A group $H = \langle G\rangle$ of order $p$ is said to satisfy the *computational Diffie-Hellman* assumption if for all PPT $A$:

$$
\Pr\left[A(G, xG, yG) = (xy)G \;:\; x, y \gets Z_p\right]
= \mathrm{negl}(\lambda)
$$
{% endassumption %}

In short, CDH says that given $xG$ and $yG$, you cannot compute $xyG$.

{% assumption %}
**Assumption 2 (DDH)** A group $H = \langle G\rangle$ of order $p$ is said to satisfy the *decisional Diffie-Hellman* assumption if for all PPT $A$:

$$
\Pr\left[
  A(G, xG, yG, Z) = b \;:\;
  \begin{aligned}
    &x, y \gets Z_p,\ b \gets \{0,1\}, \\
    &z_0 = xy,\ z_1 \gets Z_p, \\
    &Z = z_bG
  \end{aligned}
\right] = \frac{1}{2} + \mathrm{negl}(\lambda)
$$
{% endassumption %}

In short, given three group elements X, Y and Z, you cannot tell whether they form a Diffie-Hellman tuple or not.

{% assumption %}
**Assumption 3 (DLog)** A group $H = \langle G\rangle$ of order $p$ is said to satisfy the *discrete log* assumption if for all PPT $A$:

$$
\Pr\left[A(G, xG) = x \;:\; x \gets Z_p\right]
= \mathrm{negl}(\lambda)
$$
{% endassumption %}

In short, given $xG$, it is hard to recover $x$. 

Notice that all these assumptions have the same essence of some hardness related to when we put some value in the exponent. Are these assumptions equivalent?

<figure style="width: 400px; max-width: 100%; margin: 1.5rem auto; text-align: center;">
  <img src="floater.jpeg" alt="chamomile" style="display: block; width: 100%; height: auto;">
  <figcaption style="margin-top: 0.5rem; font-size: 0.875em; font-style: italic;">Gosh I hate teabags that float.</figcaption>
</figure>

## What relations do we already know 

Two relations are trivial: DDH implies CDH and CDH implies DLog. We prove them for completeness.

{% assumption %}
**Lemma 1 (DDH $\implies$ CDH)** Let $H = \langle G\rangle$ be a group of order $p$ that satisfies DDH. Then it also satisfies CDH.

*Proof.* Let's assume for contradiction that $H$ does not satisfy CDH. That is, there is an algorithm $A$ that always returns a group element and computes $xyG$ from $xG$ and $yG$ with a non-negligible success probability of $e$. We can now construct an algorithm $B$ that can break the DDH assumption: given $X, Y, Z$, run $\hat{Z} = A(G, X, Y)$ and output 0 if $\hat{Z} = Z$ and 1 otherwise.

If $b=0$, then $Z=xyG$ and $B$ wins exactly when $A$ answers correctly, which happens with probability $e$. If $b=1$, then $Z$ is uniformly random and independent of $\hat{Z}$. They match with probability $1/p$, so $B$ wins with probability $1-1/p$. Hence,

$$
\Pr[B\text{ wins}] = \frac{e}{2} + \frac{1-1/p}{2}
= \frac{1}{2} + \frac{e-1/p}{2}.
$$

Since $1/p$ is negligible, $B$ has a non-negligible advantage over $1/2$.

This contradicts our original assumption that $H$ satisfies DDH, and hence $H$ must satisfy CDH.
{% endassumption %}

{% assumption %}
**Lemma 2 (CDH $\implies$ DLog)** Let $H = \langle G\rangle$ be a group of order $p$ that satisfies CDH. Then it also satisfies DLog.

*Proof.* Let's assume for contradiction that $H$ does not satisfy DLog. That is, there is an algorithm $A$ that can successfully compute $x$ from $xG$ with a non-negligible success probability of $e$. We can now construct an algorithm $B$ that can break the CDH assumption: given $X, Y$, run $\hat{x} = A(G, X)$ and $\hat{y} = A(G, Y)$ with independent randomness, and output $(\hat{x}\hat{y})G$. Since $X$ and $Y$ are sampled independently, both calls succeed with probability $e^2$, so $B$ wins with probability at least $e^2$, which is non-negligible.

This contradicts our original assumption that $H$ satisfies CDH, and hence $H$ must satisfy DLog.
{% endassumption %}

## What about the other way?

Is the converse of the above statements also true? That is, (1) Does CDH imply DDH? and (2) Does DLog imply CDH? There has been some work on both statements.

**Does CDH imply DDH?** For the first case, we know of some examples of groups in which even if we assume CDH holds, DDH provably does not hold.

{% assumption %}
**Lemma 3** Consider a cyclic group $H = \langle G\rangle$ of known order $2p$ for a prime $p$. Suppose CDH holds for $H$. Still, DDH does not hold for $H$.

*Proof.* Given $X, Y, Z \in H$, we can construct an algorithm that succeeds in checking whether $X, Y, Z$ form a DDH tuple:
1. Set $e_x = 1\{pX = 0_H\}, e_y = 1\{pY = 0_H\}$ and $e_z = 1\{pZ = 0_H\}$
2. Output $e_z \oplus (e_x \lor e_y)$

Let's see what's happening here. Multiplying a group element with $p$ gives you either $0_H$ or $pG$. Why? If $X = xG$ for some $x\in Z_{2p}$, then $pX = pxG$. If $x$ is even, $px$ is a multiple of the order $2p$, hence $pX = 0_H$. If $x$ is odd, that is $x = 2n + 1$, then $px = 2pn + p \equiv p \pmod{2p}$, so $pX = pG$. So this acts as the test of parity of $x$. So, $e_x$, $e_y$ and $e_z$ denote whether $x, y$ and $z$ are even or not, respectively.

If $X, Y, Z$ is a DDH tuple (w.p. 1/2), then $z = x \cdot y$. That means that $z$ is even if either of $x$ or $y$ is even. So, in this case, $e_z = e_x \lor e_y$, so $e_z \oplus (e_x \lor e_y) = 0$ and our distinguisher always wins in this case.

If $X, Y, Z$ is not a DDH tuple (w.p. 1/2), then there is no relation between parities of $x, y$ and $z$. So we only win with probability $1/2$.

The total probability of winning is therefore $1/2 \cdot 1 + 1/2 \cdot 1/2 = 3/4$, which is a non-negligible win advantage over $1/2$.
{% endassumption %}

More generally, all groups with pairings satisfy this case. In fact, this motivates a new group definition: groups that satisfy CDH even when an adversary is given a DDH oracle are said to satisfy the *GapDH* assumption.

**Does DLog imply CDH?** In this case, existing results are of a different essence. We know of groups where both assumptions are equivalent: DLog is a necessary and sufficient assumption for CDH. Prior works do not construct a group (similar to the previous simple construction) where even if DLog is assumed to be hard, CDH is easy.

## This paper: construction of a group satisfying DLog but not CDH

As the sub-heading says, for a prime $p$ this paper constructs a group of order $p^2$ in which CDH does not hold even if DLog holds.

{% assumption %}
**Lemma 4** Consider a group $H = \langle G\rangle$ of prime order $p$ which satisfies DLog. Construct a new group $H' = (Z_p \times H, \boxplus)$ of $p^2$ elements (and order). Operation $\boxplus$ is defined by:
$$
(a, X) \boxplus (b, Y) = (a + b \mod p,  X+Y + \lfloor \frac{a+b}{p}\rfloor G)
$$

$(0, 0_H)$ is the identity and $(1, 0_H)$ is the generator of the group. 

The group $H'$ satisfies DLog, but not CDH.

*Proof.* See the proofs of Lemmas 6 and 7. Together they imply this lemma.
{% endassumption %}

Before we prove this, let's see the intuition behind the $\boxplus$ operation. When we add two numbers in the standard decimal system, we add the lower digits and add the carry to the upper digits. This is exactly that: we work over modulo-$p$ digits rather than $10$, we limit ourselves to two digits, and the higher digit is over the exponent. If $X = xG$ and $Y = yG$, then the second digit of the result is $(x + y + \lfloor \frac{a+b}{p}\rfloor)G$. $\lfloor \frac{a+b}{p}\rfloor$ is the carry bit.

We know how to do addition in this group. What is the corresponding multiplication (with a scalar) operation? You can use the same intuition to get the result. But I recommend you to prove it; you can do it using induction. Given an expression for $q\cdot(1, 0_H)$, does the same expression work for $(q+1)\cdot(1, 0_H)$?

{% assumption %}
**Lemma 5** Consider $H'$ defined in Lemma 4. Let $q \in Z$. Then, the expression for $q \cdot (1, 0_H)$, that is $(1, 0_H)$ added $q$ times, is $(q \mod p, \lfloor \frac{q\mod p^2}{p}\rfloor G)$.
{% endassumption %}

Now, to prove Lemma 4, we need to show two things: $H'$ satisfies DLog and $H'$ does not satisfy CDH. We first show $H'$ satisfies DLog. (p.s. paper shows a stronger lemma: DLog is *equivalent* for both groups.)

{% assumption %}
**Lemma 6** If $H$ satisfies DLog, $H'$ satisfies DLog.

*Proof.* Assume for contradiction that $H'$ does not satisfy DLog. There is a PPT $A$ that solves DLog for $H'$ with success probability $e$. We can build a PPT $B$ that solves DLog in $H$:

1. Receive $X \in H$ from the challenger and sample a uniform $a \in Z_p$.
2. $t = A((1, 0_H), (a, X))$
3. Output $\lfloor t/p\rfloor$

The input $A$ gets is uniformly random. If $A$ succeeds with probability $e$, $B$ succeeds with probability $e$, as it simply extracts the higher digit, which should be the hidden exponent of $X$.
{% endassumption %}

Now, we show that CDH is not satisfied by $H'$.

{% assumption %}
**Lemma 7** $H'$ does not satisfy CDH. Specifically, the following algorithm computes $Z = (xy)\cdot (1, 0_H)$ from just $X = x\cdot (1, 0_H)$ and $Y = y\cdot (1, 0_H)$ (without access to $x$ and $y$) with probability 1:
1. Let $X = (x_0, X')$ and $Y = (y_0, Y')$
2. Output $(x_0y_0 \mod p,\ x_0\cdot Y' + y_0\cdot X' + (\lfloor \frac{x_0 y_0}{p}\rfloor)G)$

*Proof.* All we need to show is that $(xy)\cdot (1, 0_H)$ is equal to the element output by the algorithm. Based on the definition of the group, it is clear that $x_0 = x \mod p$ and $y_0 = y \mod p$. Let $x_1 = \lfloor\frac{x}{p}\rfloor$ and $y_1 = \lfloor\frac{y}{p}\rfloor$. Per definition of $X$ and $Y$, $X' = x_1G$ and $Y'=y_1G$. Also:

$$
x = x_0 + p \cdot x_1
$$
$$
y = y_0 + p \cdot y_1
$$
Hence,
$$
\begin{aligned}
xy &= x_0y_0 + p(x_0y_1 + y_0x_1) + p^2x_1y_1 \\
   &\equiv x_0y_0 + p(x_0y_1 + y_0x_1) \pmod{p^2}
\end{aligned}
$$
$$
xy \equiv x_0y_0 \pmod{p}
$$
Notice that one of the terms vanishes when working mod $p^2$ and three terms vanish when working mod $p$. Using Lemma 5, we have:
$$
(xy)\cdot (1, 0_H) = (xy \mod p, \lfloor\frac{xy \mod p^2}{p}\rfloor G)
$$
$$
= (x_0y_0 \mod p, (x_0y_1 + y_0x_1 + \lfloor\frac{x_0y_0}{p}\rfloor)G)
$$
$$
= (x_0y_0 \mod p, (x_0y_1)G + (y_0x_1)G + \lfloor\frac{x_0y_0}{p}\rfloor G)
$$
$$
= (x_0y_0 \mod p, x_0(y_1G) + y_0(x_1G) + \lfloor\frac{x_0y_0}{p}\rfloor G)
$$
$$
= (x_0y_0 \mod p, x_0Y' + y_0X' + \lfloor\frac{x_0y_0}{p}\rfloor G)
$$

which is exactly what the algorithm outputs. Hence, the algorithm outputs the solution to the CDH problem in $H'$.
{% endassumption %}

Pretty elegant! We therefore have a group that satisfies DLog but not CDH. We have more reason why we should be precise on what assumptions we make.

## Open Problem

The paper mentions: 

{% quote %}
Moreover, we are not aware of any group family in which the two assumptions [CDH and DDH] are provably equivalent and plausibly hold.
{% endquote %}

Translated, we do not know of a group structure that, if it satisfies CDH, also satisfies DDH, and vice versa. The paper mentions that we do have a counterpart result for DLog and CDH. The CDH–DDH pair is unexplored.

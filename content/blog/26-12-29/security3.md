---
title: "Security Proofs #3: Hybrid Argument (and some misc cool facts)"
description: Understanding the ever important hybrid lemma, followed by some other useful lemmas for working with distributions.
date: 2026-12-29
draft: false
series: security-proofs
---

## Introduction

Say you build a cool new crypto application that relies on two assumptions. Let's call them $A$ and $B$, and lets call your application's indistinguishability property $D_1 \approx_c D_2$ . So we have

$$
A\ \text{and}\ B \implies D_1 \approx_c D_2
$$

If we try our contrapositive here:

$$
D_1 {\not\approx}_c D_2 \implies \neg A\ \text{or}\ \neg B
$$

This means that if an attacker can distinguish $D_1$ from $D_2$, it must have broken at least one of the two assumptions. In [Part 1](/blog/26-06-14/security1/) and [Part 2](/blog/26-11-22/security2/), there was only one assumption, so we knew exactly what to build: a single reduction that turns any attacker into a solver for that assumption. Here, we have an *or* on the right-hand side, and a single direct reduction runs into a wall. Because we treat the attacker as a black box, we do not know *which* assumption it is exploiting—if $A$ holds and the attacker is breaking $B$, no reduction can possibly turn that attacker into a break of $A$. More concretely, when we try to embed a challenge for $A$ into the security game, $B$ *gets in the way*: $D_1$ and $D_2$ differ in both components at once, and our reduction cannot change the $B$-part to match $A$'s hidden challenge without already knowing the answer to that challenge.

## Example: Sending a Message to Two Recipients

Suppose Carol wants to send the same private message $m$ to both Alice and Bob. Alice uses ElGamal encryption (which we proved is IND-CPA secure under DDH in [Part 2](/blog/26-11-22/security2/)); call her scheme $E_A$ and let assumption $A$ be that $E_A$ is IND-CPA secure. Bob uses a different public-key encryption scheme $E_B$ (for instance, one built from another hard problem); let assumption $B$ be that $E_B$ is IND-CPA secure.

To send $m$ to both of them, Carol encrypts $m$ separately under each public key and sends the pair of ciphertexts:

$$
\bigl(E_A(pk_A, m),\ E_B(pk_B, m)\bigr).
$$

We want to prove that this two-recipient scheme is IND-CPA secure. Recall from [Part 2](/blog/26-11-22/security2/) that in the IND-CPA game, the attacker sees the public keys $(pk_A, pk_B)$, chooses two messages $m_0$ and $m_1$, and tries to guess which one was encrypted. Equivalently, we want the distribution where both ciphertexts encrypt $m_0$ to be indistinguishable from the one where both encrypt $m_1$:

$$
D_1 = \bigl(E_A(pk_A, m_0),\ E_B(pk_B, m_0)\bigr)
\qquad\text{and}\qquad
D_2 = \bigl(E_A(pk_A, m_1),\ E_B(pk_B, m_1)\bigr).
$$

Clearly we need both assumptions: if an eavesdropper can break either Alice's scheme or Bob's scheme, it learns which message Carol sent.

Now suppose an efficient attacker $\mathcal{A}$ can distinguish $D_1$ from $D_2$, and let's try to use $\mathcal{A}$ directly to build a reduction $\mathcal{R}$ that breaks Alice's scheme $E_A$ (assumption $A$):

1. $\mathcal{R}$ plays the IND-CPA game for $E_A$ and receives Alice's public key $pk_A$ from its challenger.
2. $\mathcal{R}$ generates a key pair $(pk_B, sk_B)$ for Bob's scheme $E_B$ itself, and gives $(pk_A, pk_B)$ to $\mathcal{A}$.
3. $\mathcal{A}$ picks two messages $m_0, m_1$. $\mathcal{R}$ forwards them to its $E_A$ challenger and receives a challenge ciphertext $C_A = E_A(pk_A, m_b)$ for a hidden bit $b \in \{0, 1\}$.
4. Now $\mathcal{R}$ must produce Bob's ciphertext $C_B$ and hand $(C_A, C_B)$ to $\mathcal{A}$ so it can use $\mathcal{A}$'s guess $\widehat{b}$ to guess $b$

Here is where $B$ gets in the way. What should $\mathcal{R}$ encrypt in $C_B$?

- To show $\mathcal{A}$ the distribution $D_1$ when $b=0$ and $D_2$ when $b=1$, $\mathcal{R}$ needs $C_B = E_B(pk_B, m_b)$—it has to encrypt the *same* message $m_b$ that is hidden inside $C_A$. **But $\mathcal{R}$ does not know $b$!** Figuring out $b$ is the exact task $\mathcal{R}$ is trying to solve.
- What if $\mathcal{R}$ tries to sidestep this by always encrypting $m_0$ for Bob, sending $\bigl(C_A,\ E_B(pk_B, m_0)\bigr)$? When $b=0$, $\mathcal{A}$ sees $D_1$, as expected. When $b=1$, however, $\mathcal{A}$ sees $\bigl(E_A(pk_A, m_1),\ E_B(pk_B, m_0)\bigr)$—a mismatched pair where Alice gets $m_1$ and Bob gets $m_0$. That is *not* $D_2$, and our assumption about $\mathcal{A}$ tells us nothing about how it behaves on mismatched pairs. In fact, if $\mathcal{A}$ ignores $C_A$ completely and wins purely by breaking Bob's scheme $E_B$, then Bob's ciphertext encrypts $m_0$ in *both* cases ($b=0$ and $b=1$). $\mathcal{A}$ behaves identically either way, and $\mathcal{R}$ learns nothing about $b$.

Trying to build a direct reduction against Bob's scheme $E_B$ hits the exact mirror image of the same wall: $\mathcal{R}$ gets $C_B = E_B(pk_B, m_b)$ for an unknown $b$, and cannot construct a matching $C_A = E_A(pk_A, m_b)$.

Notice, though, that the mismatched pair $\bigl(E_A(pk_A, m_1),\ E_B(pk_B, m_0)\bigr)$ was not a dead end. When we fixed Bob's ciphertext to $m_0$, the two cases $b=0$ and $b=1$ differed *only* in Alice's ciphertext—so $B$ was no longer in the way. The **hybrid argument** turns this observation into a proof technique: instead of jumping from $D_1$ to $D_2$ in one leap, we step through intermediate distributions that change one component at a time.

## Hybrid Lemma

Let's first formally define and prove what hybrid argument or lemma is.

{% assumption %}
**Lemma 3.1.** Let $X_0, X_1, \dots, X_k$ be a sequence of distributions, where $k = k(\lambda) = \operatorname{poly}(\lambda)$. Suppose that for every efficient distinguisher $D$, there is a negligible function $\mu(\lambda)$ such that for all $i \in \{0, 1, \dots, k-1\}$

$$
\left|\Pr[D(1^\lambda, X_i) = 1] - \Pr[D(1^\lambda, X_{i+1}) = 1]\right| \le \mu(\lambda).
$$

Then $X_0 \approx_c X_k$.

**Proof.** Fix an efficient distinguisher $D$, and let $\mu(\lambda)$ be the negligible function given by the hypothesis. By a telescoping sum, all the intermediate terms cancel:

$$
\Pr[D(1^\lambda, X_0) = 1] - \Pr[D(1^\lambda, X_k) = 1]
= \sum_{i=0}^{k-1} \Bigl(\Pr[D(1^\lambda, X_i) = 1] - \Pr[D(1^\lambda, X_{i+1}) = 1]\Bigr).
$$

Taking absolute values and applying the triangle inequality gives

$$
\begin{aligned}
\left|\Pr[D(1^\lambda, X_0) = 1] - \Pr[D(1^\lambda, X_k) = 1]\right|
&= \left|\sum_{i=0}^{k-1} \Bigl(\Pr[D(1^\lambda, X_i) = 1] - \Pr[D(1^\lambda, X_{i+1}) = 1]\Bigr)\right| \\
&\le \sum_{i=0}^{k-1} \left|\Pr[D(1^\lambda, X_i) = 1] - \Pr[D(1^\lambda, X_{i+1}) = 1]\right| \\
&\le \sum_{i=0}^{k-1} \mu(\lambda) \\
&= k(\lambda) \cdot \mu(\lambda).
\end{aligned}
$$

It remains to verify that $k(\lambda) \cdot \mu(\lambda)$ is negligible. Since $k(\lambda)$ is a polynomial in $\lambda$, there is a positive integer $d$ and a threshold $N_1 \ge 1$ such that $k(\lambda) \le \lambda^d$ for all $\lambda \ge N_1$. Fix any positive integer $c$. Because $\mu$ is negligible (recall the definition from [Part 1](/blog/26-06-14/security1/)), there is a threshold $N_2$ such that $\mu(\lambda) < 1/\lambda^{c+d}$ for all $\lambda \ge N_2$. Thus, for every $\lambda \ge \max(N_1, N_2)$,

$$
k(\lambda) \cdot \mu(\lambda)
\le \lambda^d \cdot \mu(\lambda)
< \lambda^d \cdot \frac{1}{\lambda^{c+d}}
= \frac{1}{\lambda^c}.
$$

Since $c$ was arbitrary, $k(\lambda) \cdot \mu(\lambda)$ is negligible. Therefore $D$'s advantage in distinguishing $X_0$ from $X_k$ is negligible, so $X_0 \approx_c X_k$.
{% endassumption %}

*Remark.* Why does Lemma 3.1 ask for a single bound $\mu(\lambda)$ across all hops rather than a separate negligible bound $\mu_i(\lambda)$ for each hop? When $k$ is constant—or when the hops rely on a constant number of distinct assumptions, as in our example above—we can simply take $\mu(\lambda) = \max_i \mu_i(\lambda)$, which is still negligible. When $k = \operatorname{poly}(\lambda)$ grows with $\lambda$, however, a maximum over $k(\lambda)$ arbitrary negligible functions is not guaranteed to stay negligible, so we need a single uniform bound across the hops (for instance, when all hops reduce uniformly to the same underlying assumption). Can you come up with a set of negligible functions that sum up to something not negligible?

<figure style="width: 400px; max-width: 100%; margin: 1.5rem auto; text-align: center;">
  <img src="ai.jpeg" alt="mistor beast" style="display: block; width: 100%; height: auto;">
  <figcaption style="margin-top: 0.5rem; font-size: 0.875em; font-style: italic;">The miserable state of AI-generated research, exploited by capitalists like Mr Beast. But we are better, scoff, for we understand our proofs so much better, thanks to the ever omnipresent hybrid lemma.</figcaption>
</figure>

## Hybrid Lemma in Action

Okay great, we have a lemma. Now what? Let's return to our two-recipient encryption example. We want to prove that $D_1$ and $D_2$ are computationally indistinguishable. To use the hybrid lemma, we need intermediate distributions—or, in crypto lingo, **hybrid distributions**—connecting $D_1$ to $D_2$. That brings us to both the beauty and the ugliness of the hybrid lemma: the intermediate distributions can be *anything* we want, as long as every adjacent pair stays computationally indistinguishable.

Why is this beautiful? Because our hybrids do not have to correspond to any real-world protocol or sensible scenario. A hybrid can bend the rules of the real system—encrypting mismatched messages for Alice and Bob, replacing values with random noise, or letting the experiment cheat with information it wouldn't normally have—as long as it helps the proof and the adjacent distributions remain indistinguishable.

Why is it ugly? Because *we* are the ones who have to come up with those unintuitive distributions. Designing the right sequence of hybrids—small enough that each hop goes through, yet still bridging $D_1$ to $D_2$—is often the hardest and least obvious part of a security proof.

Let's try using the lemma to prove security of our two-recipient encryption example.

### Defining the Hybrids

Fortunately, for our two-recipient encryption example, the intermediate hybrid is already staring us in the face. For the attacker's chosen messages $m_0$ and $m_1$ (under public keys $pk_A$ and $pk_B$), define the following three distributions:

$$
\begin{aligned}
H_0 &= \bigl(E_A(pk_A, m_0),\ E_B(pk_B, m_0)\bigr) = D_1, \\
H_1 &= \bigl(E_A(pk_A, m_1),\ E_B(pk_B, m_0)\bigr), \\
H_2 &= \bigl(E_A(pk_A, m_1),\ E_B(pk_B, m_1)\bigr) = D_2.
\end{aligned}
$$

Notice that $H_1$ is the exact mismatched pair we ran into earlier: Alice gets $m_1$ while Bob gets $m_0$. Moving from $H_0$ to $H_1$ changes *only* Alice's ciphertext (leaving Bob's fixed at $m_0$), and moving from $H_1$ to $H_2$ changes *only* Bob's ciphertext (leaving Alice's fixed at $m_1$).

By **Lemma 3.1** (with $k = 2$), showing $H_0 \approx_c H_1$ and $H_1 \approx_c H_2$ is enough to conclude $D_1 = H_0 \approx_c H_2 = D_2$.

### Hop 1: $H_0 \approx_c H_1$

We prove $H_0 \approx_c H_1$ using assumption $A$ (that Alice's scheme $E_A$ is IND-CPA secure). Let $\mathcal{A}$ be any efficient distinguisher that outputs a bit $\widehat{b} \in \{0, 1\}$. We build an efficient reduction $\mathcal{R}_A$ that plays the IND-CPA game against $E_A$:

1. $\mathcal{R}_A$ receives Alice's public key $pk_A$ from the $E_A$ challenger.
2. $\mathcal{R}_A$ generates a key pair $(pk_B, sk_B)$ for Bob's scheme $E_B$ itself, and sends $(pk_A, pk_B)$ to $\mathcal{A}$.
3. $\mathcal{A}$ chooses two messages $m_0$ and $m_1$. $\mathcal{R}_A$ forwards $(m_0, m_1)$ to the $E_A$ challenger and receives $C_A = E_A(pk_A, m_b)$ for a uniform hidden bit $b \in \{0, 1\}$.
4. $\mathcal{R}_A$ computes $C_B = E_B(pk_B, m_0)$—always encrypting $m_0$—and hands $(C_A, C_B)$ to $\mathcal{A}$.
5. $\mathcal{A}$ outputs $\widehat{b}$, and $\mathcal{R}_A$ outputs $\widehat{b}$ as its guess for $b$.

Now check the two cases:

- **When $b = 0$:** $(C_A, C_B) = \bigl(E_A(pk_A, m_0),\ E_B(pk_B, m_0)\bigr)$, so $\mathcal{A}$ sees **exactly $H_0$**.
- **When $b = 1$:** $(C_A, C_B) = \bigl(E_A(pk_A, m_1),\ E_B(pk_B, m_0)\bigr)$, so $\mathcal{A}$ sees **exactly $H_1$**.

Unlike our failed direct reduction earlier, Bob's scheme never gets in the way: $C_B$ is fixed to $m_0$ in both $H_0$ and $H_1$, so $\mathcal{R}_A$ does not need to know $b$ to generate it.

Let's compute $\mathcal{R}_A$'s IND-CPA advantage from [Part 2](/blog/26-11-22/security2/):

$$
\begin{aligned}
\Pr[\widehat{b} = b]
&= \frac{1}{2}\Pr[\widehat{b} = 0 \mid b = 0] + \frac{1}{2}\Pr[\widehat{b} = 1 \mid b = 1] \\
&= \frac{1}{2}\bigl(1 - \Pr[\widehat{b} = 1 \mid b = 0]\bigr) + \frac{1}{2}\Pr[\widehat{b} = 1 \mid b = 1] \\
&= \frac{1}{2} + \frac{1}{2}\Bigl(\Pr[\mathcal{A}\text{ outputs }1\text{ in }H_1] - \Pr[\mathcal{A}\text{ outputs }1\text{ in }H_0]\Bigr).
\end{aligned}
$$

Subtracting $\frac{1}{2}$ and taking absolute values gives

$$
\operatorname{Adv}_{\mathrm{IND\text{-}CPA}}(\mathcal{R}_A)
= \left|\Pr[\widehat{b} = b] - \frac{1}{2}\right|
= \frac{1}{2}\left|\Pr[\mathcal{A}\text{ outputs }1\text{ in }H_0] - \Pr[\mathcal{A}\text{ outputs }1\text{ in }H_1]\right|.
$$

Since $\mathcal{R}_A$ runs $\mathcal{A}$ once and does only a small amount of extra work, it is efficient whenever $\mathcal{A}$ is. By assumption $A$, $\operatorname{Adv}_{\mathrm{IND\text{-}CPA}}(\mathcal{R}_A)$ is negligible. Therefore, $\mathcal{A}$'s distinguishing advantage between $H_0$ and $H_1$ is at most some negligible function $\mu_0(\lambda) = 2\operatorname{Adv}_{\mathrm{IND\text{-}CPA}}(\mathcal{R}_A)$, so $H_0 \approx_c H_1$.

### Hop 2: $H_1 \approx_c H_2$

We prove $H_1 \approx_c H_2$ with the mirror-image reduction $\mathcal{R}_B$ using assumption $B$ (that Bob's scheme $E_B$ is IND-CPA secure):

1. $\mathcal{R}_B$ receives Bob's public key $pk_B$ from the $E_B$ challenger.
2. $\mathcal{R}_B$ generates a key pair $(pk_A, sk_A)$ for Alice's scheme $E_A$ itself, and sends $(pk_A, pk_B)$ to $\mathcal{A}$.
3. $\mathcal{A}$ chooses $m_0$ and $m_1$. $\mathcal{R}_B$ forwards $(m_0, m_1)$ to the $E_B$ challenger and receives $C_B = E_B(pk_B, m_b)$ for a uniform hidden bit $b \in \{0, 1\}$.
4. $\mathcal{R}_B$ computes $C_A = E_A(pk_A, m_1)$—always encrypting $m_1$—and hands $(C_A, C_B)$ to $\mathcal{A}$.
5. $\mathcal{A}$ outputs $\widehat{b}$, and $\mathcal{R}_B$ outputs $\widehat{b}$ as its guess for $b$.

Checking the two cases:

- **When $b = 0$:** $(C_A, C_B) = \bigl(E_A(pk_A, m_1),\ E_B(pk_B, m_0)\bigr)$, so $\mathcal{A}$ sees **exactly $H_1$**.
- **When $b = 1$:** $(C_A, C_B) = \bigl(E_A(pk_A, m_1),\ E_B(pk_B, m_1)\bigr)$, so $\mathcal{A}$ sees **exactly $H_2$**.

By the exact same calculation as in Hop 1,

$$
\operatorname{Adv}_{\mathrm{IND\text{-}CPA}}(\mathcal{R}_B)
= \frac{1}{2}\left|\Pr[\mathcal{A}\text{ outputs }1\text{ in }H_1] - \Pr[\mathcal{A}\text{ outputs }1\text{ in }H_2]\right|.
$$

By assumption $B$, $\operatorname{Adv}_{\mathrm{IND\text{-}CPA}}(\mathcal{R}_B)$ is negligible, so $\mathcal{A}$'s distinguishing advantage between $H_1$ and $H_2$ is bounded by a negligible function $\mu_1(\lambda) = 2\operatorname{Adv}_{\mathrm{IND\text{-}CPA}}(\mathcal{R}_B)$, giving $H_1 \approx_c H_2$.

### Putting It Together

For any efficient attacker $\mathcal{A}$, let $\mu(\lambda) = \max\bigl(\mu_0(\lambda), \mu_1(\lambda)\bigr)$, which is negligible. Both adjacent hops have distinguishing advantage at most $\mu(\lambda)$, so applying **Lemma 3.1** with $k = 2$ gives

$$
D_1 = H_0 \approx_c H_2 = D_2.
$$

In fact, from the proof of Lemma 3.1, $\mathcal{A}$'s distinguishing advantage between $D_1$ and $D_2$ is at most $\mu_0(\lambda) + \mu_1(\lambda)$, which means its IND-CPA advantage in the two-recipient game is

$$
\operatorname{Adv}_{\mathrm{IND\text{-}CPA}}(\mathcal{A})
= \frac{1}{2}\left|\Pr[\mathcal{A}\text{ outputs }1\text{ in }D_1] - \Pr[\mathcal{A}\text{ outputs }1\text{ in }D_2]\right|
\le \operatorname{Adv}_{\mathrm{IND\text{-}CPA}}(\mathcal{R}_A) + \operatorname{Adv}_{\mathrm{IND\text{-}CPA}}(\mathcal{R}_B).
$$

Since both terms on the right are negligible, $\operatorname{Adv}_{\mathrm{IND\text{-}CPA}}(\mathcal{A})$ is negligible. Thus Carol's two-recipient encryption scheme is IND-CPA secure whenever both $E_A$ and $E_B$ are IND-CPA secure.

## What happened?

Notice that $H_1$ does not make any sense: we are building an application where both parties receive the same message. Yet, we send different messages in $H_1$, which is completely stupid. But hey, $H_0 \approx_c H_1$ and $H_1 \approx_c H_2$, so $H_0 \approx_c H_2$ and that's all we care about.

Note that hybrid lemma also works for same assumption invoked multiple times; this is specifically useful in multi-party computation protocols, where we argue about arbitrary circuits and same gate might occur multiple times.

## Some other cool facts about distributions

This is just an additional addendum about working with distributions, not necessarily useful for hybrid lemma, but important for security proofs in general.

### 1. Closure under efficient computation (post-processing)

If two distributions are computationally indistinguishable, running any efficient algorithm (i.e., a probabilistic polynomial-time Turing machine) on top of a sample from either distribution produces outputs that are *still* computationally indistinguishable. Post-processing cannot magically create a distinction that wasn't already efficiently detectable.

{% assumption %}
**Lemma 3.2.** Let $X \approx_c Y$, and let $M$ be any probabilistic polynomial-time algorithm. Then

$$
M(1^\lambda, X) \approx_c M(1^\lambda, Y).
$$

**Proof.** Fix any efficient distinguisher $D$ for $M(1^\lambda, X)$ versus $M(1^\lambda, Y)$. Build a new distinguisher $D'$ for $X$ versus $Y$ as follows: on input $(1^\lambda, z)$, run $w \leftarrow M(1^\lambda, z)$ and output $D(1^\lambda, w)$.

Because both $M$ and $D$ run in polynomial time, $D'$ is efficient. By construction,

$$
\left|\Pr[D'(1^\lambda, X) = 1] - \Pr[D'(1^\lambda, Y) = 1]\right|
= \left|\Pr[D(1^\lambda, M(1^\lambda, X)) = 1] - \Pr[D(1^\lambda, M(1^\lambda, Y)) = 1]\right|.
$$

Since $X \approx_c Y$, the left-hand side is negligible. Thus the right-hand side is negligible as well, so $M(1^\lambda, X) \approx_c M(1^\lambda, Y)$.
{% endassumption %}

Notice that the efficiency of $M$ is essential here: an unbounded machine (say, one that brute-forces discrete logs) could easily turn two computationally indistinguishable distributions into two completely distinguishable ones. In proofs, this lemma is constantly used whenever you feed a challenge into the rest of a protocol—in fact, pairing $C_A$ with a freshly computed $E_B(pk_B, m_0)$ in Hop 1 above is just a randomized post-processing step!

### 2. Many independent samples stay indistinguishable

Suppose $X$ and $Y$ are **efficiently sampleable** distributions with $X \approx_c Y$. Then giving an attacker $k = \operatorname{poly}(\lambda)$ independent samples from $X$ is still indistinguishable from giving it $k$ independent samples from $Y$.

{% assumption %}
**Lemma 3.3.** Let $X$ and $Y$ be efficiently sampleable distributions with $X \approx_c Y$, and let $k = k(\lambda) = \operatorname{poly}(\lambda)$ with $k(\lambda) \ge 1$. Let $X^{(k)} = (X_1, \dots, X_k)$ and $Y^{(k)} = (Y_1, \dots, Y_k)$ denote $k$ independent samples from $X$ and $Y$, respectively. Then $X^{(k)} \approx_c Y^{(k)}$.

**Proof.** For each $i \in \{0, 1, \dots, k\}$, define the hybrid $H_i$ to consist of $i$ independent samples from $Y$ followed by $k - i$ independent samples from $X$, so that $H_0 = X^{(k)}$ and $H_k = Y^{(k)}$.

Fix any efficient distinguisher $D$ for $X^{(k)}$ versus $Y^{(k)}$, and build an efficient distinguisher $D'$ for a single sample from $X$ versus $Y$:

1. Receive $(1^\lambda, z)$.
2. Pick $i \in \{0, 1, \dots, k-1\}$ uniformly at random.
3. Sample $y_1, \dots, y_i$ independently from $Y$ and $x_{i+2}, \dots, x_k$ independently from $X$.
4. Output $D\bigl(1^\lambda, (y_1, \dots, y_i, z, x_{i+2}, \dots, x_k)\bigr)$.

Since $X$ and $Y$ are efficiently sampleable and $k = \operatorname{poly}(\lambda)$, $D'$ is efficient. When $z$ is drawn from $X$, the tuple passed to $D$ has distribution $H_i$; when $z$ is drawn from $Y$, it has distribution $H_{i+1}$. Averaging over the uniform choice of $i$ and applying a telescoping sum gives

$$
\begin{aligned}
\left|\Pr[D'(1^\lambda, X) = 1] - \Pr[D'(1^\lambda, Y) = 1]\right|
&= \left|\frac{1}{k}\sum_{i=0}^{k-1} \Pr[D(1^\lambda, H_i) = 1] - \frac{1}{k}\sum_{i=0}^{k-1} \Pr[D(1^\lambda, H_{i+1}) = 1]\right| \\
&= \frac{1}{k}\left|\Pr[D(1^\lambda, H_0) = 1] - \Pr[D(1^\lambda, H_k) = 1]\right|.
\end{aligned}
$$

Because $X \approx_c Y$, the left-hand side is bounded by some negligible function $\mu(\lambda)$. Multiplying by $k(\lambda)$ shows that $D$'s advantage between $X^{(k)}$ and $Y^{(k)}$ is at most $k(\lambda) \cdot \mu(\lambda)$, which is negligible (just as in Lemma 3.1). Thus $X^{(k)} \approx_c Y^{(k)}$.
{% endassumption %}

Notice why efficient sampleability matters: $D'$ needs to generate the other $k - 1$ samples on its own! (Also, this proof is a nice example of the hybrid argument when $k = \operatorname{poly}(\lambda)$ grows with $\lambda$: picking $i$ at random gives a single reduction $D'$ and avoids having to bound $k(\lambda)$ separate negligible functions.)

<figure style="width: 400px; max-width: 100%; margin: 1.5rem auto; text-align: center;">
  <img src="christmas.jpeg" alt="Christmas Tree." style="display: block; width: 100%; height: auto;">
  <figcaption style="margin-top: 0.5rem; font-size: 0.875em; font-style: italic;">I stayed in College Park for the winter break this time. It is super quiet and sometimes pretty.</figcaption>
</figure>

### 3. Statistical indistinguishability implies computational indistinguishability

Sometimes two distributions are close *even to an all-powerful distinguisher*, with no hardness assumption needed at all. For two discrete distributions $X$ and $Y$ over a set $S$, their **statistical distance** (or total variation distance) is

$$
\Delta(X, Y) = \frac{1}{2} \sum_{x \in S} \left|\Pr[X = x] - \Pr[Y = x]\right|.
$$

For **any** distinguisher $D$—efficient or unbounded—we have

$$
\left|\Pr[D(X) = 1] - \Pr[D(Y) = 1]\right| \le \Delta(X, Y).
$$

To see why, let $p(x) = \Pr[D(x) = 1] \in [0, 1]$, and split $S$ into $S^+ = \{x : \Pr[X = x] \ge \Pr[Y = x]\}$ and $S^- = \{x : \Pr[X = x] < \Pr[Y = x]\}$. Since both distributions sum to $1$, the total positive difference $\sum_{x \in S^+} (\Pr[X=x] - \Pr[Y=x])$ equals the total negative difference $\sum_{x \in S^-} (\Pr[Y=x] - \Pr[X=x]) = \Delta(X, Y)$. Weighting each term by $p(x) \in [0, 1]$ can only keep the difference between $-\Delta(X, Y)$ and $+\Delta(X, Y)$.

When $\Delta(X, Y)$ is negligible, we say $X$ and $Y$ are **statistically indistinguishable** ($X \approx_s Y$). This gives a handy hierarchy for hybrid hops:

$$
\text{identical }(\Delta = 0)
\implies
\text{statistically indistinguishable }(X \approx_s Y)
\implies
\text{computationally indistinguishable }(X \approx_c Y).
$$

In real proofs, many hybrid hops are purely statistical—for instance, switching from sampling a uniform element of $\mathbb{Z}_q$ to sampling a uniform *nonzero* element of $\mathbb{Z}_q$ changes the distribution by statistical distance $1/q$ (negligible when $q$ is exponential in $\lambda$).

### 4. The "bad event" lemma

Often two hybrids behave **identically** unless some rare "bad" event $E$ occurs—for example, two independently sampled keys happen to collide, or a random exponent happens to be $0$.

Suppose $X$ and $Y$ can be generated using the same underlying randomness so that $X = Y$ whenever $E$ does *not* occur. Then for any distinguisher $D$ (even unbounded),

$$
\left|\Pr[D(X) = 1] - \Pr[D(Y) = 1]\right| \le \Pr[E].
$$

The proof is just a few lines: because $X = Y$ whenever $\neg E$ holds, we have $\Pr[D(X) = 1 \land \neg E] = \Pr[D(Y) = 1 \land \neg E]$. Splitting each probability into the $E$ and $\neg E$ cases cancels the $\neg E$ terms:

$$
\left|\Pr[D(X) = 1] - \Pr[D(Y) = 1]\right|
= \left|\Pr[D(X) = 1 \land E] - \Pr[D(Y) = 1 \land E]\right|
\le \Pr[E],
$$

since both $\Pr[D(X) = 1 \land E]$ and $\Pr[D(Y) = 1 \land E]$ lie in $[0, \Pr[E]]$. Thus, whenever $\Pr[E]$ is negligible, you can rule out the bad event in a single hybrid hop without touching any computational assumption.

*Note*: AI used for polishing text and finding bugs and typos.
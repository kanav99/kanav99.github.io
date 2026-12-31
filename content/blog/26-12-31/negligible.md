---
title: "When negligible stops negligibling"
description:
date: 2026-12-31
draft: false
tags: crypto
---

This post is based on a failed attempt to prove a lemma in my previous [security proof blogpost](/blog/26-12-29/security3/). I was trying to prove the following conjecture:

{% assumption %}
**Conjecture 1.** Let $\lambda$ be the security parameter and $\{\mu_1, \mu_2, \dots \mu_k\}$ be a list of polynomial-many ($k = \text{poly}(\lambda)$) negligible functions. Then, $S(\lambda) = \sum_{i=1}^{k(\lambda)} \mu_i(\lambda)$ is also negligible.
{% endassumption %}

Well, talking to AI revealed that this is actually not true. And I am, quite frankly, bamboozled. Let me show you the counterexample. But first, definition of negligible.

{% assumption %}
**Definition 1.** A function $\nu(\lambda)$ is negligible if, for every positive integer $c$, there exists an $N$ such that

$$
\lambda \geq N \implies \nu(\lambda)<\frac{1}{\lambda^c}.
$$
{% endassumption %}

{% assumption %}
**Counterexample to Conjecture 1.** Let $k = \lambda$ and let $\{\mu_1, \mu_2, \dots \mu_k\}$ be defined by:
$$
\mu_i(\lambda) = \begin{cases} 1 & \text{if } \lambda = i \\ 0 & \text{if } \lambda \neq i\end{cases}
$$

Then, every individual $\mu_i$ is negligible, but the sum $S(\lambda) = \sum_{i=1}^{k(\lambda)} \mu_i(\lambda)$ is not negligible.
{% endassumption %}

Why is that? $\mu_i$ eventually always becomes 0 after $N = i + 1$, so it is trivially less than all possible $1/\lambda^c$ for all $c$ after $N$. However, let's see what's up with $S(\lambda)$.

$$
S(\lambda) = \sum_{i=1}^{k(\lambda)} \mu_i(\lambda)
= \mu_\lambda(\lambda) = 1
$$

$S(\lambda) = 1$ is a constant function! And therefore can never be smaller than all inverse polynomials, which are less than or equal to 1.

## So why does this break our intuition?
Because we tend to think of a negligible function as simply "tiny," whereas Definition 1 only promises that it becomes tiny *eventually*—after its own personal threshold $N_i$. Before $N_i$, a negligible function is allowed to be as big as it wants (even $1$). When you sum a *constant* number of negligible functions $\mu_1, \dots, \mu_k$, there are only finitely many thresholds $N_1, \dots, N_k$, so $\lambda$ eventually passes $\max(N_1, \dots, N_k)$, and from that point on every term is tiny at the same time. When $k(\lambda)$ grows with $\lambda$, however, you keep pulling fresh functions into the sum whose thresholds $N_i$ stay ahead of $\lambda$—so at every $\lambda$, at least one term is still in its "allowed to be big" phase. In quantifier terms (from [Part 1](/blog/26-06-14/security1/)), having a threshold for each function ($\forall i\,\exists N_i$) is not the same as having a single threshold that works for all of them at once ($\exists N\,\forall i$).


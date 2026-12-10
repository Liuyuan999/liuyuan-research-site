---
title: "SURF: Steering the Scalarization Weight to Uniformly Traverse the Pareto Front"
description: "A tutorial on Pareto-front coverage, scalarization geometry, and warm-started weight refinement."
---

# SURF: Steering the Scalarization Weight to Uniformly Traverse the Pareto Front

**Liuyuan Jiang, Chentong Huang, Lisha Chen**<br>
University of Rochester · NeurIPS 2026

[Paper](https://arxiv.org/abs/2605.20619) · [Code](https://github.com/Liuyuan999/MOO_Uniform_PF) · [Talk](#talk) · [Slides PDF](../../dist/assets/surf/talk/SURF-talk-slides.pdf) · [Poster PDF](../../dist/assets/surf/SURF-poster.pdf)

<a id="tldr"></a>

## TL;DR

<aside class="surf-takeaway takeaway-main" aria-label="Key takeaway">
<p class="takeaway-label">Key takeaway</p>

**Uniform weights do not generally produce uniformly spaced trade-offs.** A small change in a scalarization weight can sweep a long stretch of the Pareto front or barely move the solution.

</aside>

- **SURF learns how weights traverse the front.** It estimates cumulative distance from the current solutions and places the next weights at equal distance targets.
- **Training continues as weights change.** Each scalarized problem receives finite inner updates, warm-started from its preceding checkpoint. Under the paper's regularity and inner-solver conditions, the joint estimation and optimization error contracts geometrically to an $\mathcal O(N^{-2})$ reconstruction floor, where $N$ is the number of front segments.
- **The allocation matters in applications.** In Deep Sea Treasure, SURF reduces spacing CV from **1.091 to 0.081** relative to uniform weights under a matched total inner-iteration budget, while also improving front approximation. [Table 1](https://arxiv.org/html/2605.20619v2#S4.T1).

<div class="surf-talk" id="talk" role="region" aria-labelledby="talk-title">
<div class="talk-heading">
<div>
<p class="talk-meta">DynaFront at NeurIPS 2026 · 13 min 53 sec</p>
<h3 id="talk-title">Watch the talk</h3>
</div>
<a class="button" href="../../dist/assets/surf/talk/SURF-talk-slides.pdf" target="_blank" rel="noopener">Slides (PDF)</a>
</div>
<video class="surf-talk-video" controls playsinline preload="metadata" poster="../../dist/assets/surf/talk/cover.jpg" width="1600" height="900" aria-label="SURF research talk presented by Liuyuan Jiang">
<source src="https://github.com/Liuyuan999/liuyuan-research-site/releases/download/surf-talk-2026/SURF-talk.mp4" type="video/mp4">
<p><a href="https://github.com/Liuyuan999/liuyuan-research-site/releases/download/surf-talk-2026/SURF-talk.mp4">Download the talk recording</a>.</p>
</video>
<div class="talk-links">
<p>Liuyuan Jiang · University of Rochester</p>
<a href="https://github.com/Liuyuan999/liuyuan-research-site/releases/download/surf-talk-2026/SURF-talk.mp4" download>Download video (MP4)</a>
<a href="https://github.com/Liuyuan999/liuyuan-research-site/releases/tag/surf-talk-2026">On GitHub</a>
</div>
</div>

[Example](#interactive) · [The weight dial](#weight-dial) · [SURF Algorithm](#algorithm) · [Applications](#applications) · [Citation](#citation)

<a id="interactive"></a>

## Why uniform weights give uneven Pareto-front coverage

<a id="moo"></a>

**Multi-objective optimization (MOO)** minimizes competing losses over a feasible set $\mathcal U$:

$$
\min_{\mathbf u\in\mathcal U}\mathbf h(\mathbf u)=[h_1(\mathbf u);\ldots;h_M(\mathbf u)].
$$

Different users may favor different trade-offs on the **Pareto front (PF)**, where improving one loss requires worsening another. Providing a collection of models lets users choose among these compromises. A **preference distribution** describes how densely the collection should represent different regions of the front.

<div class="preference-media-pair">
<figure class="preference-media-card">
<div class="preference-media-stage">
<a class="paired-figure-link" href="../../dist/assets/surf/preferences-weight-front.png" target="_blank" rel="noopener" aria-label="Open the preference illustration at full resolution">
<img src="../../dist/assets/surf/preferences-weight-front.png" width="1122" height="430" loading="lazy" decoding="async" alt="A scalarization-weight dial selects a point on the Pareto front; a user's preference distribution describes the desired allocation of solutions.">
</a>
</div>
<figcaption>A weight selects one trade-off; a preference distribution allocates a collection.</figcaption>
</figure>
<figure class="preference-media-card" data-surf-animation>
<div class="preference-media-stage">
<a class="paired-figure-link" href="../../dist/assets/surf/weight-front-traversal.gif" target="_blank" rel="noopener" aria-label="Open the weight-to-front animation at full resolution">
<div class="weight-motion-frame">
<img src="../../dist/assets/surf/weight-front-traversal-still.png" data-motion-image data-motion-src="../../dist/assets/surf/weight-front-traversal.gif" data-still-src="../../dist/assets/surf/weight-front-traversal-still.png" width="704" height="526" loading="lazy" decoding="async" alt="As the weight advances in equal steps, the corresponding Pareto-front point travels at changing speeds.">
<span class="weight-speed-tag speed-fast-one" aria-hidden="true">fast</span>
<span class="weight-speed-tag speed-slow-one" aria-hidden="true">slow</span>
<span class="weight-speed-tag speed-fast-two" aria-hidden="true">fast</span>
<span class="weight-speed-tag speed-slow-two" aria-hidden="true">slow</span>
</div>
</a>
</div>
<figcaption>Equal steps in $w$ need not travel equal front distances.</figcaption>
<button class="motion-toggle" type="button" data-motion-toggle aria-pressed="false" hidden>Play animation</button>
</figure>
</div>

Before a particular region is prioritized, we can offer a collection that represents the full range of trade-offs evenly. For a two-objective front, this means placing solutions at equal arc-length intervals along the curve. This is the uniform-coverage target studied by SURF.

**Linear scalarization** combines the losses into one objective:

$$
\operatorname{LS}_{\mathbf h}(\mathbf u;\mathbf w)=\sum_{m=1}^{M}w_mh_m(\mathbf u),\qquad w_m\geq0,\quad\sum_{m=1}^{M}w_m=1.
$$

<details>
<summary>How the baseline solutions are computed</summary>

The NSGA-III, UMOD, and OLS point sets were computed for this illustration. NSGA-III and UMOD use seed 7, $N+1$ population members, and $481(N+1)$ objective-vector evaluations each. UMOD runs 240 generations and makes four learned-front/preference updates. OLS uses $N+1$ exact scalarized solves, selecting weights through optimistic support priorities. Uniform Weight and SURF use the exact quadratic solution path, with SURF selecting equal-arc targets in the fixed evaluation coordinates.

The population methods share an objective-evaluation budget; the analytic scalarization methods use their stated oracle budgets. The metrics describe these toy collections. The stored points are displayed directly, without inserting endpoints or projecting solutions onto the front.

[NSGA-III](https://pymoo.org/algorithms/moo/nsga3.html) · [UMOD](https://openreview.net/pdf?id=WoEXVQcHFw) · [OLS implementation](https://github.com/LucasAlegre/morl-baselines/blob/ee60a9bd16a6a77e4d0a28239925ad349ba9bb38/morl_baselines/multi_policy/linear_support/linear_support.py) · [Point sets and full settings](../../dist/assets/surf/quadratic-baselines.json)

</details>

<details>
<summary>The exact quadratic example from Appendix F.1</summary>

In this one-dimensional example, the paper denotes the decision variable by $x\in[0,1]$, playing the role of $\mathbf u$ in the general formulation. The raw objectives and exact scalarized solution are

$$
h_1^p(x)=\frac{\sqrt p}{2}(x-1)^2,\qquad h_2(x)=\frac{x^2}{2},\qquad x_w^*=\frac{\sqrt p\,w}{1+(\sqrt p-1)w}.
$$

Here $w\in[0,1]$ weights the first objective and $1-w$ weights the second. The illustration reports both objectives in the fixed evaluation coordinates $\bar{\mathbf h}(x)=((1-x)^2,x^2)$. The raw objectives determine $x_w^*$, while $\bar{\mathbf h}$ determines the displayed front and its arc length. This is why changing $p$ changes traversal while keeping the curve fixed. [Appendix F.1](https://arxiv.org/html/2605.20619v2#A6.SS1).

</details>

Varying scalarization weights generates a collection of solutions, but equal weight increments can produce very different movements along the front. The example compares **Uniform Weight**, **SURF's uniform arc-length targets**, **NSGA-III**, **UMOD**, and **OLS** on the same quadratic problem. Each selected method has its own marker shape and color.

The **parameter $p$ controls distortion in the weight-to-front map**. Increasing it from 1 to 9 strengthens the clustering induced by uniform weights while the displayed curve stays fixed. The **segment count $N$** sets the collection size to $N+1$ solutions. The recorded comparison includes $p\in\{1,4,9\}$ and $N\in\{9,15,31\}$.

[Open the coverage demonstration](https://liuyuan999.github.io/liuyuan-research-site/papers/surf/#interactive)

![Selectable Uniform Weight, SURF, NSGA-III, UMOD, and OLS solutions on the same fixed quadratic evaluation front.](../../dist/assets/surf/interactive-illustration-preview.png)

*Shown at $p=9$ with $N=9$, giving 10 solutions per method. All methods are visible in this snapshot and can be selected individually in the demonstration. Both objective axes have the same unit scale.*

<aside class="surf-takeaway takeaway-coverage">

**Takeaways.** The allocation rule determines which compromises a collection represents. Arc-gap CV measures the relative variation in neighboring traveled distances, so zero means equal arc-length gaps. Front span measures how much of the curve lies between the collection's outermost solutions; reading both values shows spacing and extent together.

</aside>

<a id="motivation"></a>

### Reaching the front and distributing solutions

A finite collection of models should represent the available compromises. A front with crowded samples near one end and large gaps elsewhere gives a user fewer useful choices, even when each sampled solution is Pareto optimal.

![Comparison of NSGA-II, uniformly spaced weighted sums, and uniform Pareto-front coverage with SURF.](../../dist/assets/surf/moo-coverage-comparison.png)

*Schematic comparison of front coverage. Evolutionary search and weighted-sum training provide different routes to the front. SURF adjusts the weighted-sum route to distribute its solutions by front distance.*

The weights live on the **$(M-1)$-dimensional simplex** $\Delta_M=\{\mathbf w\geq0:\sum_mw_m=1\}$. A regular, nondegenerate Pareto front also has dimension $M-1$. In the bi-objective case, a weight interval and a front curve are both one-dimensional. Their matching dimensions make a weight-based parameterization possible, but do not make equal weight increments correspond to equal front distances.

### Hidden convexity explains what scalarization can reach

The paper studies objectives with a hidden strongly convex representation. A bijection $g:\mathcal U\to\mathcal X$ changes coordinates from $\mathbf u$ to $\mathbf x=g(\mathbf u)$, with

$$
h_m(\mathbf u)=f_m(g(\mathbf u)),\qquad m=1,\ldots,M.
$$

Each $f_m$ is strongly convex in the hidden variable $\mathbf x$. The bold $\mathbf x$ denotes hidden coordinates; the scalar $x$ above is the decision variable of the one-dimensional example. Thus, an objective can be nonconvex in the original parameterization while having a strongly convex representation in another space.

![The original parameter space and hidden convex space, connected by the bijection g.](https://arxiv.org/html/2605.20619v2/figures/parameter_space.png)

*The change of coordinates preserves objective values. Under [Assumption 1](https://arxiv.org/html/2605.20619v2#Thmassumption1), weighted sums have unique minimizers, and sweeping the simplex reaches the entire Pareto front. [Proposition 1 and Figure 4](https://arxiv.org/html/2605.20619v2#S2).*

This gives the geometric basis for steering: a weight selects a well-defined Pareto point. The remaining task is to determine how far that point moves when the weight changes. KL-regularized tabular reinforcement learning provides a concrete hidden-space construction, developed in the [reinforcement learning application](#applications).

### One weighted objective preserves the training pipeline

![Task data pass through a trainable model to produce objective losses, which scalarization combines into one weighted training loss.](../../dist/assets/surf/scalarization-training-flow.png)

In a **forward pass**, the model with parameters $\mathbf u$ produces the task losses $h_1(\mathbf u),\ldots,h_M(\mathbf u)$. The weighted sum produces one training loss. In the **backward pass**, its gradient is the same weighted sum of the task gradients, $\nabla_{\mathbf u}\operatorname{LS}_{\mathbf h}=\sum_mw_m\nabla_{\mathbf u}h_m$. Standard backpropagation and an optimizer such as Adam can therefore train each scalarized model.

For reinforcement learning, weighted rewards feed the policy optimizer. SURF uses the resulting objective values to adjust the weights, while each training slot continues through the same inner solver. The geometry update operates on a small collection of objective vectors.

<a id="weight-dial"></a>

## The weight dial: speed, distance, and coverage

For two objectives, write $\mathbf w=[w;1-w]$, with $w\in[0,1]$. Increasing $w$ gives the first loss more weight. The scalarized optimum changes, moving its objective vector along the front:

$$
w\ \longmapsto\ \mathbf u_w^*=\arg\min_{\mathbf u\in\mathcal U}\operatorname{LS}_{\mathbf h}(\mathbf u;w)\ \longmapsto\ \mathbf f_{\rm PF}(w)=\mathbf h(\mathbf u_w^*).
$$

Return to the [quadratic example](#interactive) with $p=9$. Here the decision is scalar $x$, and $x_w^*=3w/(1+2w)$. We now measure distances in the raw objective coordinates $(h_1^9(x),h_2(x))$. Both axes use the same unit scale, so the displayed geometry preserves these distances. At $w=0.25$, the optimum is $x_w^*=0.5$, giving the front point $(0.375,0.125)$.

[Open the linked weight, speed, and CDF demonstration](https://liuyuan999.github.io/liuyuan-research-site/papers/surf/#weight-dial)

![Linked plots of the Pareto point, traversal speed, and cumulative front fraction for a moving scalarization weight.](../../dist/assets/surf/weight-dial-preview.png)

*One weight controls all three plots. The orange markers identify the selected front point, its traversal speed, and the fraction of front length reached.*

### The point moves at a changing speed

Compare two equal turns of the dial: from $w=0$ to $0.1$, and from $w=0.8$ to $0.9$. Each advances the weight by one-tenth of its range, but the first covers much more of the curve. The local rate of front movement per unit change in weight is the **traversal speed**

$$
v(w):=\left\|\frac{\partial}{\partial w}\mathbf f_{\rm PF}(w)\right\|.
$$

The Euclidean norm measures objective-space distance per unit change in weight. In this example, $v(0)=9$ and $v(1)=1/3$. A small weight increment therefore produces much more movement near the start of the path. Uniform weights inherit this variation in speed, which produces uneven front coverage.

### Arc length records the distance traveled

To place solutions evenly, we need to locate them by the distance traveled along the curve. Adding the local movements from weight zero to weight $w$ gives the **cumulative arc length**

$$
s(w):=\int_0^w v(p)\,\mathrm dp.
$$

Here $p$ is a dummy integration variable; it is separate from the distortion parameter in the quadratic example. The value $s(1)$ is the total front length. Dividing by that total turns the traveled distance into a fraction of the front:

$$
\Phi(w):=\frac{s(w)}{s(1)}.
$$

The readout at $w=0.25$ gives $\Phi(0.25)\approx0.666$: one quarter of the weight interval has already traversed about two-thirds of the front. Viewed as a **cumulative distribution function (CDF)** on weights, $\Phi$ assigns each weight interval the fraction of front length it traverses. Its density is $v(w)/s(1)$.

### Choose front positions, then read off the weights

The CDF maps a weight to a front fraction. For uniform coverage, choose the desired front fractions first and use the inverse map to find their weights. For example, placing a solution halfway along this curve means solving $\Phi(w)=0.5$. Reading across from 0.5 on the CDF axis and down to the weight axis gives $w\approx0.147$.

With a budget of $N+1$ solutions, divide the front into $N$ segments and select the weights at fractions $n/N$:

$$
w_n=\Phi^{-1}\!\left(\frac nN\right),\qquad n=0,\ldots,N.
$$

Each selected weight reaches its prescribed front fraction, so neighboring solutions satisfy

$$
s(w_{n+1})-s(w_n)=\frac{s(1)}N,\qquad n=0,\ldots,N-1.
$$

<aside class="surf-takeaway takeaway-rule">

This is the **inverse-CDF rule** for equal arc-length coverage. It selects smaller weight increments where traversal is fast and larger increments where traversal is slow. Advancing by equal front fractions in the demonstration shows the result: each step covers the same front distance, while the weight increments adjust to the local traversal speed.

</aside>

### From a preferred trade-off to its weight

<details class="model-note" id="preference-example">
<summary>The symmetric quadratic example</summary>

Uniform coverage chooses $q_n=n/N$. A user can instead request a particular front position $q_n\in[0,1]$ and set $w_n=\Phi^{-1}(q_n)$, as in the paper's [preference-aware sampling rule](https://arxiv.org/html/2605.20619v2#S1). Here $q_n$ expresses the preference as a fraction of front length, while $\Phi$ describes the geometry needed to translate that request into a weight.

Consider a symmetric quadratic with decision $\mathbf u=[u_1;u_2]\in\mathbb R^2$:

$$
h_1(\mathbf u)=\frac{u_1^2+4u_2^2}{5},\qquad h_2(\mathbf u)=\frac{4(1-u_1)^2+(1-u_2)^2}{5}.
$$

The two losses compete between $\mathbf u=[0;0]$ and $\mathbf u=[1;1]$. Along their Pareto front, both objectives range from 0 to 1. Increasing $q_n$ moves from the second loss's minimum toward the first loss's minimum. The axes below use equal units, so distances on the displayed curve retain their geometric meaning.

The scalarized optimum is

$$
\mathbf u_w^*=\left[\frac{4(1-w)}{4-3w};\frac{1-w}{1+3w}\right].
$$

Substituting it into $\mathbf h$ gives $\mathbf f_{\rm PF}(w)$; integrating the norm of its derivative gives the reference $\Phi$. This illustrative instance belongs to the quadratic family analyzed in [Appendix C.4](https://arxiv.org/html/2605.20619v2#A3.SS4). Both objectives are strongly convex in $\mathbf u$, so the hidden-coordinate map is the identity: $\mathbf x=g(\mathbf u)=\mathbf u$.

</details>

[Open the preference-to-weight demonstration](https://liuyuan999.github.io/liuyuan-research-site/papers/surf/#preference-demo)

![A desired front fraction is mapped through the inverse CDF to a scalarization weight and its objective-space trade-off.](../../dist/assets/surf/preference-preview.png)

*With $N=12$ segments, selecting $n=3$ gives $q_n=3/12=0.25$ and $w_n\approx0.103$. Every marked position is selectable; both objective axes range from 0 to 1.*

Choose the segment count $N$, then select any index $n=0,\ldots,N$ through the controls or the marked points. The selected preference is $q_n=n/N$; increasing $N$ gives a finer set of front positions.

For example, requesting the first quarter of the front gives $w_n\approx0.103$, rather than $0.25$. Choosing $w=0.25$ directly would reach about 39.5% of this front. The inverse map adjusts the dial to deliver the requested position. Moving to $q_n=0.75$ favors a lower first loss and gives the symmetric weight $w_n\approx0.897$.

<details>
<summary>Why the inverse exists, and which distances it equalizes</summary>

Under [hidden-space regularity (Assumption 1)](https://arxiv.org/html/2605.20619v2#Thmassumption1), [constraint regularity (Assumption 2)](https://arxiv.org/html/2605.20619v2#Thmassumption2), and a [nonzero feasible trade-off (Assumption 3)](https://arxiv.org/html/2605.20619v2#Thmassumption3), [Lemma 1](https://arxiv.org/html/2605.20619v2#S2.SS1) establishes positive finite speed bounds:

$$
0<v_{\min}\leq v(w)\leq v_{\max}<\infty,\qquad w\in[0,1].
$$

Here $v_{\min}$ and $v_{\max}$ are constants bounding the speed along the path. Consequently, $\Phi$ increases strictly from zero to one, so every target front fraction determines a unique weight.

![Traversal speed, cumulative arc length, the normalized CDF, and the inverse-CDF rule for uniform front coverage.](../../dist/assets/surf/weight-dial-components.png)

Equal positions on the vertical CDF axis map to generally unequal weights on the horizontal axis. Those weights divide the front into equal arc-length intervals in the chosen objective coordinates. Rescaling an objective changes these distances, so objective units define the geometry of uniform coverage.

</details>

<a id="algorithm"></a>

## SURF Algorithm

The inverse-CDF rule gives the weights once $\Phi$ is known. SURF estimates this map from the current objective vectors while continuing to train their scalarized models.

![A known CDF selects weights directly; SURF learns the CDF through warm-started scalarized solves, objective-space distances, and damped map updates.](../../dist/assets/surf/surf-algorithm-overview.png)

*With a known $\Phi$, weights are selected directly. SURF reconstructs $\Phi_t$ from the current front samples and continues training from the existing checkpoints.*

<div class="surf-algorithm-card" id="surf-algorithm-steps">
<div class="algorithm-card-head">
<p class="algorithm-label"><a href="https://arxiv.org/html/2605.20619v2#alg1">Algorithm 1</a> · $N+1$ training slots</p>

**Initialize.** Set $\Phi_0(w)=w$, $w_n^{(0)}=n/N$, and checkpoints $\mathbf u_n^{(-1)}$, for $n=0,\ldots,N$.

### For $t=0,1,\ldots$

</div>
<div class="algorithm-step step-train">

#### Parallel finite inner steps

Run $K$ steps in each slot, warm-started from its preceding checkpoint. Adam is one possible $\operatorname{InnerSolver}$; the slots can run in parallel.

$$
\mathbf u_n^{(t)}=\operatorname{InnerSolver}\!\left(w_n^{(t)};\mathbf u_{\mathrm{init}}=\mathbf u_n^{(t-1)}\right).
$$

</div>
<div class="algorithm-step step-geometry">

#### Objective-space chord lengths

Set $\tilde s^{(t)}(w_0^{(t)})=0$ and accumulate neighboring objective-space distances for $n=0,\ldots,N-1$:

$$
\tilde s^{(t)}(w_{n+1}^{(t)})=\tilde s^{(t)}(w_n^{(t)})+\left\|\mathbf h(\mathbf u_{n+1}^{(t)})-\mathbf h(\mathbf u_n^{(t)})\right\|.
$$

</div>
<div class="algorithm-step step-geometry">

#### Smooth interpolation and normalization

Interpolate $\tilde s^{(t)}(w)$ smoothly and monotonically for all $w\in[0,1]$. Normalize the cumulative length to obtain the reconstructed CDF:

$$
\tilde\Phi_t(w)=\frac{\tilde s^{(t)}(w)}{\tilde s^{(t)}(1)}.
$$

</div>
<div class="algorithm-step step-map">

#### Damped CDF update

Blend the reconstruction with the current estimate, using $\alpha\in(0,1]$:

$$
\Phi_{t+1}(w)=\alpha\tilde\Phi_t(w)+(1-\alpha)\Phi_t(w).
$$

</div>
<div class="algorithm-step step-map">

#### Weight update

Invert the updated map at the uniform front positions:

$$
w_n^{(t+1)}=\Phi_{t+1}^{-1}\!\left(\frac nN\right),\qquad n=0,\ldots,N.
$$

</div>
<div class="algorithm-card-foot">

The next round uses the new weights and continues each slot from its updated checkpoint $\mathbf u_n^{(t)}$.

</div>
</div>

### Follow refinement in the quadratic example

The [symmetric quadratic example](#preference-example) lets us examine these updates against a reference CDF computed from its exact solution path. Both objective axes span 0–1 and use equal physical units. The curve and axes stay fixed across rounds and solver settings.

[Open the SURF refinement demonstration](https://liuyuan999.github.io/liuyuan-research-site/papers/surf/#refinement-demo)

![Three aligned panels show the symmetric Pareto front, the estimated CDF, and a shared plot of CDF error, inner optimization error, and their sum.](../../dist/assets/surf/refinement-preview.png)

*Shown at round 20 with $N=12$, one gradient step per slot in each round, and $\alpha=0.5$. The three panels show current solutions and equal-arc targets, the CDF estimate, and the two errors with their sum. All panels follow the same round control.*

The default uses **one gradient step per slot**, **20 refinement rounds**, and $\alpha=0.5$. At initialization, $t=0$, every slot is at $\mathbf u=[0;1]$, whose objective vector is $(0.8,0.8)$. All blue points therefore coincide. Training begins at $t=1$; the current solutions then spread toward the front and its equal-arc targets. By round 20, the weight assigned to the quarter-front target is about $0.1044$, compared with the reference $\Phi^{-1}(0.25)\approx0.1029$.

Blue points show current solutions, while green rings mark equal-arc targets. The adjacent CDF panel shows how the estimated map changes as those solutions improve. The error panel plots CDF discrepancy $\|\Phi_t-\Phi\|_\infty$, inner optimization error $\max_n\|\mathbf x_n^{(t)}-\mathbf x_{w_n^{(t)}}^*\|$, and their sum on a fixed linear axis. Here $\mathbf x=\mathbf u$.

From initialization to round 20, inner error falls from about $1.131$ to $0.00281$, while CDF error falls from about $0.163$ to $0.00574$. Their plotted sum falls from about $1.294$ to $0.00855$. The theorem below scales the inner term by $C(N)$ when combining the two errors.

The default **1 gradient step** shows how warm starts bring the solutions toward their changing weighted optima. Selecting **8 gradient steps** or **Exact solution** makes the comparison across segment counts focus more closely on reconstruction accuracy. With **Exact solution**, inner error is zero from the first solve onward. Increasing $N$ improves geometric resolution once the solutions track their weights accurately.

### What the convergence bound tells us

The two errors interact. An inaccurate CDF moves a slot to an unsuitable weight. An inaccurate inner solution perturbs the distances used to reconstruct the next CDF. The analysis therefore controls them together.

Let $\mathbf x_n^{(t)}=g(\mathbf u_n^{(t)})$ be the current solution in hidden coordinates, and let $\mathbf x_w^*$ be the exact scalarized optimum there. The paper measures the joint error by

$$
\mathcal E_t=\|\Phi_t-\Phi\|_\infty+C(N)\max_{0\leq n\leq N}\|\mathbf x_n^{(t)}-\mathbf x_{w_n^{(t)}}^*\|.
$$

The first term is the largest CDF discrepancy over all weights. The second is the largest inner-solution error, with $C(N)=\Theta(N)$ accounting for how point errors affect the accumulated chord lengths. An accurate map places the weights near their target front fractions, while accurate inner solutions place the returned models near the corresponding Pareto points.

The analysis assumes [hidden-space regularity (Assumption 1)](https://arxiv.org/html/2605.20619v2#Thmassumption1), [constraint regularity (Assumption 2)](https://arxiv.org/html/2605.20619v2#Thmassumption2), and a [nonzero feasible trade-off (Assumption 3)](https://arxiv.org/html/2605.20619v2#Thmassumption3). With sufficiently many segments relative to the geometric constants, damping $0<\alpha\leq1/2$, and the inner-solver budget in [Remark 1](https://arxiv.org/html/2605.20619v2#Thmremark1), [Theorem 1](https://arxiv.org/html/2605.20619v2#Thmtheorem1) gives

$$
\mathcal E_t\leq\left(1-\frac\alpha4\right)^t\mathcal E_0+\mathcal O(N^{-2}).
$$

<aside class="surf-takeaway takeaway-theory">

**Theory takeaway.** Outer refinement reduces the contribution of the initial error geometrically. The remaining $\mathcal O(N^{-2})$ term describes the resolution of reconstructing the front from finitely many solutions. The example's controls correspond to distinct parts of this result:

</aside>

- **Outer rounds $t$ refine the allocation.** The estimated map improves as warm-started solutions track their changing weights.
- **Segments $N$ set geometric resolution.** Even exact scalarized solutions describe the curve through finitely many points. Once segments have length of order $N^{-1}$, each chord–arc discrepancy is of order $N^{-3}$. Accumulating $N$ such discrepancies gives the $N^{-2}$ scale in the reconstruction bound.
- **Inner steps $K$ control tracking accuracy.** Each round needs enough progress for the solutions to follow their new weights. For a linearly convergent inner solver, the prescribed budget grows logarithmically with $N$, with problem-dependent constants.

<details>
<summary>Regularity, inner-solver budget, and numerical settings</summary>

[Assumption 1](https://arxiv.org/html/2605.20619v2#Thmassumption1) supplies hidden strong convexity and smoothness. [Assumption 2](https://arxiv.org/html/2605.20619v2#Thmassumption2) requires fixed regular active constraints and Lagrangian-Hessian regularity. [Assumption 3](https://arxiv.org/html/2605.20619v2#Thmassumption3) prevents the feasible trade-off from vanishing. These conditions provide the smooth, invertible solution path used in the analysis.

Remark 1 requires $K$ inner steps to reduce the distance to the scalarized optimum by a factor of $\mathcal O(s(1)/N)$. For a linearly convergent solver, this yields a logarithmic budget in $N$. Theorem 1 also requires sufficiently many segments relative to the path's speed variation and smoothness. Under the stated conditions, Equation 16 relates the CDF and solution accuracy to neighboring-gap CV, giving $\mathcal O(N^{-1})$ spacing CV after sufficient refinement.

The refinement demonstration uses the symmetric quadratic from the preference example, with $\mathbf x=\mathbf u$. It fixes $\alpha=0.5$ and uses piecewise cubic Hermite interpolation (PCHIP) for cumulative chord lengths at the current weights. Finite inner solves use gradient descent with step size $5/8$, initialized at $\mathbf u_n^{(-1)}=[0;1]$ in each slot and continued from the preceding round. The exact-solve option uses $\mathbf u_w^*$ directly. Dense numerical integration supplies the reference CDF. The display includes the untrained initialization at $t=0$ and then counts completed inner updates. Algorithm 1 denotes the pre-training checkpoints by $\mathbf u_n^{(-1)}$. Each trained frame shows the CDF used to select its weights; reconstruction from that frame supplies the next map.

</details>

<a id="applications"></a>

## Application: Reinforcement Learning and LLM Finetuning

Each scalarized RL problem trains a policy for one balance of rewards. SURF changes those balances during training to spread a collection of policies across the front. The experiments test this allocation on control tasks and on LLM finetuning with competing response rewards.

<div class="application-highlights" aria-label="Application result highlights">
<article class="application-result result-rl">
<p class="result-domain">Reinforcement learning · Deep Sea Treasure</p>
<p class="result-measure">Spacing CV ↓</p>
<p class="result-values"><span>1.091</span><span class="result-arrow" aria-label="to">→</span><strong>0.081</strong></p>
<p class="result-comparison">Uniform weights → SURF</p>
<p class="result-context">16 policies per method; matched total inner iterations. <a href="https://arxiv.org/html/2605.20619v2#S4.T1">Table 1</a></p>
</article>
<article class="application-result result-llm">
<p class="result-domain">LLM finetuning · Reddit summarization</p>
<p class="result-measure">Mean spacing CV ↓</p>
<p class="result-values"><span>0.65</span><span class="result-arrow" aria-label="to">→</span><strong>0.30</strong></p>
<p class="result-comparison">Uniform weights → SURF</p>
<p class="result-context">Six adapters per method; matched per-slot PPO budget. <a href="https://arxiv.org/html/2605.20619v2#S4.T2">Table 2</a></p>
</article>
</div>

Lower spacing CV means that neighboring solutions are more evenly separated in objective space. The experiments also measure front approximation, since even spacing is useful when the collection represents good trade-offs.

The tabular RL analysis explains the geometry through occupancy measures. A one-state bandit then makes the weighted optimum and CDF explicit. The following experiments test the allocation on control tasks and on PPO-trained language-model adapters.

<details class="application-detail">
<summary>Why KL-regularized RL has a hidden convex representation</summary>

Consider a finite discounted Markov decision process. At state $s$, the policy $\pi(a\mid s)$ assigns probabilities to actions $a$. The discount is $\gamma\in(0,1)$, the initial-state distribution is $\rho$, and the two rewards are $r_1,r_2$. Here the decision variable is $\mathbf u=\pi$. Each loss $h_m$ is the negative expected discounted return for reward $r_m$, with a Kullback–Leibler (KL) penalty of strength $\beta>0$ toward a positive reference policy $\pi_{\rm ref}$.

Policy optimization is generally nonconvex in $\pi$ because the policy changes which states and actions are visited. The **normalized occupancy measure** represents these visit frequencies directly:

$$
\mu_\pi(s,a)=(1-\gamma)\mathbb E_{\rho,\pi}\!\left[\sum_{t=0}^\infty\gamma^t\mathbf1\{s_t=s,a_t=a\}\right],\qquad \mathbf x=\operatorname{vec}(\mu_\pi).
$$

Here $\operatorname{vec}$ stacks the frequencies into $\mathbf x$. Feasible occupancies obey linear flow constraints, so they form the convex polytope

$$
\mathcal X=\{\mathbf x\geq0:(E-\gamma P)^\top\mathbf x=(1-\gamma)\rho\}.
$$

The vector $E^\top\mathbf x$ sums action occupancies within each state, and $P$ contains transition probabilities. The equality balances initial visitation and discounted incoming flow. This representation makes the conditions behind SURF's geometry concrete. [Section 2.1](https://arxiv.org/html/2605.20619v2#S2.SS1) establishes the following connections:

- **A well-defined weighted optimum.** Sufficient exploration, $E^\top\mathbf x\geq d_{\min}>0$ in every state, makes the policy-to-occupancy map bijective. KL regularization supplies the strongly convex hidden objective on the stated feasible regime, giving the unique scalarized solutions used by SURF under [Assumption 1](https://arxiv.org/html/2605.20619v2#Thmassumption1).
- **A regular response as the weight changes.** The regularized optimal occupancy is interior, so only the affine flow constraints remain active. Their Jacobian $J=(E-\gamma P)^\top$ has full row rank. Together with smoothness of the entropy objective along the interior path, this gives the regularity in [Assumption 2](https://arxiv.org/html/2605.20619v2#Thmassumption2).
- **Movement along the front.** Write $R_m$ for the vector of rewards $r_m$. [Assumption 3](https://arxiv.org/html/2605.20619v2#Thmassumption3) requires $\|\operatorname{Proj}_{\ker J}(R_1-R_2)\|\geq c>0$: the reward difference must remain nonzero along directions that preserve the flow constraints. This ensures that changing the weight changes the trade-off.

Under these conditions, the occupancy formulation gives the regular Pareto-front path needed to define $v$, $s$, and $\Phi$. The inverse-CDF rule can therefore allocate policies by distance between their objective vectors.

#### The hidden objective and its numerical check

With $R_0=\operatorname{vec}(\log\pi_{\rm ref})$, the hidden objective from Equation 8 is

$$
f_m(\mathbf x)=\beta\big(\langle\mathbf x,\log\mathbf x\rangle-\langle E^\top\mathbf x,\log(E^\top\mathbf x)\rangle-\langle R_0,\mathbf x\rangle\big)-\langle R_m,\mathbf x\rangle.
$$

The brackets denote inner products, and logarithms act componentwise. The entropy terms express the policy KL penalty through occupancy coordinates. Appendix F.3.1 checks exploration and the nonzero-trade-off condition numerically on a grid of 1,001 weights in Deep Sea Treasure, alongside the analytical occupancy-space construction.

</details>

<details class="application-detail">
<summary>Bandit example: from weighted rewards to the CDF</summary>

A multi-armed bandit gives an explicit example of the weight-to-policy map and shows how reward observations determine CDF accuracy.

With one state, a policy is a probability distribution over arms, and its normalized occupancy vector is the same distribution. The vectors $R_1,R_2$ now contain the mean rewards of each arm, and $R_0$ contains the log reference arm probabilities. With a KL penalty of strength $\beta>0$ toward that reference distribution, the scalarized optimum has the closed form

$$
\mathbf u_w^*=\operatorname{SoftMax}\!\left(R_0+\beta^{-1}(wR_1+(1-w)R_2)\right).
$$

Softmax converts the weighted reward scores into positive arm probabilities. Turning $w$ changes the balance between the two rewards and therefore the distribution over arms. Substituting these policies into the objectives traces the front. Proposition 2 gives its traversal speed $v(w)$, whose integral and normalization give $s(w)$ and $\Phi(w)$. The inverse-CDF rule now selects weights for a collection of arm-selection policies at equal front distances.

When the mean rewards are unknown, arm pulls give estimates $\hat R_1,\hat R_2$. Substituting them into the same formulas produces an estimated CDF $\hat\Phi$, and the weights become $w_n=\hat\Phi^{-1}(n/N)$. Reward-estimation accuracy therefore determines CDF accuracy in this example. Under the paper's sampling conditions, the CDF-estimation error decays at order $T^{-1/2}$, where $T$ is the number of pulls. [Section 2.1 and Appendix D.4](https://arxiv.org/html/2605.20619v2#S2.SS1).

![The bandit experiment measures CDF-estimation error as the number of arm pulls grows.](https://arxiv.org/html/2605.20619v2/error_conv.svg)

*Mean error with standard-deviation bars over 100 trials. More reward observations improve the plug-in front-fraction estimate. [Figure 5](https://arxiv.org/html/2605.20619v2#S2.F5).*

#### The closed-form traversal speed

Equation 9 gives

$$
v(w)=\beta^{-1}\sqrt{(1-w)^2+w^2}\,(R_1-R_2)^\top\big(\operatorname{Diag}(\mathbf u_w^*)-\mathbf u_w^*(\mathbf u_w^*)^\top\big)(R_1-R_2).
$$

Here $\operatorname{Diag}(\mathbf u_w^*)$ is the diagonal matrix of arm probabilities. The matrix in parentheses is the covariance of the one-hot arm indicator under that distribution. The expression quantifies how the arm probabilities and reward differences move the regularized objective vector as $w$ changes.

</details>

### Deep Sea Treasure: more distinct treasure–time choices

An agent navigates an underwater grid and stops at a treasure. Higher-value treasures generally require longer journeys. A collection that covers the front offers policies for different treasure–time compromises.

**Uniform weights**

![Several policies trained at uniform weights concentrate on similar treasure–time compromises.](https://arxiv.org/html/2605.20619v2/Uniform_Weighting.svg)

**SURF**

![Six SURF policies offer different treasure–time compromises after the weights are refined.](https://arxiv.org/html/2605.20619v2/SURF.svg)

*Each panel represents one policy, with visitation patterns and average outcomes over 50 rollouts. Uniform weights produce several similar policies, while SURF offers a progression of treasure–time compromises. These visualizations use six policies per method. [Figure 9](https://arxiv.org/html/2605.20619v2#A6.F9).*

The quantitative benchmark uses $N=15$, giving **16 policies per method**, with matched total inner iterations for optimization-based methods. SURF improves both the distribution of policies and their approximation of the front:

| Metric | Uniform weights | SURF |
| :-- | --: | --: |
| Spacing CV ↓ | 1.091 ± 0 | **0.081 ± 0** |
| Gap ratio ↓ | 17.16 ± 0 | **1.45 ± 0** |
| IGD $(\times10^{-2})$ ↓ | 4.51 ± 0 | **0.21 ± 0** |
| Hypervolume $(\times10^{-3})$ ↑ | 1.83 ± 0 | **3.87 ± 0** |

*Mean ± standard deviation over eight realizations, at the precision reported in [Table 1](https://arxiv.org/html/2605.20619v2#S4.T1). The full table includes Reward Soup, UMOD, and OLS.*

![Deep Sea Treasure front approximations from SURF and the paper's baselines.](https://arxiv.org/html/2605.20619v2/DST_PF.svg)

*SURF follows the reference front with more even spacing. Reward Soup produces evenly spaced interpolated policies away from that front, illustrating why spacing and approximation quality are evaluated together. The plotted coordinates include the experiment's regularization. [Figure 6](https://arxiv.org/html/2605.20619v2#S4.F6).*

Fishwood separates these two effects further. Its policies trade fishing rewards against wood-collection rewards. Front-approximation quality is similar across methods, while SURF reduces spacing CV from **0.194 to 0.026** relative to uniform weighting. The improvement is primarily in how the policy choices are distributed. Table 1 also reports the travel-time/action-efficiency trade-off in MO-Mountaincar, and a separate [DST timing comparison](https://arxiv.org/html/2605.20619v2#A6.F12.fig1) measures the cost of refinement.

### LLM finetuning: summary quality and faithfulness

A language model is also a policy, with rewards assigned to its generated responses. The Reddit summarization experiment uses two rewards: **summary quality and factual faithfulness**. PPO updates LoRA adapters of **Qwen2.5-0.5B-Instruct** while the backbone stays frozen. A fixed KL penalty regularizes each policy toward the reference.

<details class="application-detail">
<summary>Quality–faithfulness trade-offs: Pareto-front plot</summary>

![Reward-only quality–faithfulness trade-offs for six adapters per method: Reward Soup in orange, uniform weights in blue, and SURF in green. Both axes show negative expected rewards, so left and down indicate better outcomes.](../../dist/assets/surf/llm-quality-faithfulness-front.svg)

*Each marker represents an adapter. Moving **left** improves summary quality; moving **down** improves factual faithfulness. SURF (green) spreads its adapters across the trade-off, while uniform weights (blue) leave larger gaps. Lines connect the sampled solutions. This plot shows reward-only coordinates; the table below evaluates KL-regularized objectives.*

</details>

SURF and uniform weighting each maintain six adapters and receive **12 PPO epochs per slot after a shared 10-epoch warm start**. SURF uses five initial epochs, then seven one-epoch refinement rounds. Under this matched per-slot budget, the KL-regularized results are:

| Method | Hypervolume ↑ | Spacing CV ↓ | Gap ratio ↓ |
| :-- | --: | --: | --: |
| Reward Soup | 0.75 ± 0.30 | 1.69 ± 0.26 | 161.20 ± 15.27 |
| Uniform weights | 3.76 ± 0.31 | 0.65 ± 0.12 | 5.89 ± 1.15 |
| SURF | **4.03 ± 0.35** | **0.30 ± 0.17** | **2.93 ± 5.35** |

*Mean ± standard deviation over 10 evaluation batches of 64 prompts. Reward Soup merges endpoint adapters. The matched PPO training-budget comparison is SURF against uniform weighting. [Table 2](https://arxiv.org/html/2605.20619v2#S4.T2).*

<aside class="surf-takeaway takeaway-application">

**Application takeaway.** With the same per-slot PPO budget, SURF's six adapters give more evenly distributed quality–faithfulness trade-offs and higher mean hypervolume. In Deep Sea Treasure, the same allocation idea produces distinct policy choices while improving front approximation.

</aside>

<details class="application-detail">
<summary>How to read spacing and front-approximation metrics</summary>

**Spacing CV** is the standard deviation of neighboring objective-space distances divided by their mean; zero means equal distances. **Gap ratio** divides the longest neighboring distance by the shortest, so it is sensitive to very short segments in its denominator. Smaller values indicate more even spacing.

**Inverted generational distance (IGD)** measures how far reference-front points lie from their nearest obtained solutions; lower is better. **Hypervolume (HV)** measures the dominated region relative to the experiment's reference point; higher is better. Reading spacing and approximation metrics together distinguishes an evenly distributed collection from one that also reaches the desired front.

</details>

<a id="citation"></a>

## Citation & following work

```bibtex
@inproceedings{jiang2026surf,
  title = {{SURF}: Steering the Scalarization Weight to Uniformly Traverse the Pareto Front},
  author = {Jiang, Liuyuan and Huang, Chentong and Chen, Lisha},
  booktitle = {Advances in Neural Information Processing Systems},
  year = {2026}
}
```

### Following work

**[SURFACE: Preference Distribution Matching on Pareto Fronts via Scalarization Steering](https://arxiv.org/abs/2611.17484)**<br>
Liuyuan Jiang, Prasanna Sattigeri, Lisha Chen. *arXiv preprint arXiv:2611.17484*, 2026.

SURFACE extends scalarization steering to a desired distribution over the Pareto front with multiple objectives. It estimates how weight-grid regions map to front area and redistributes the weights to match the target mass.

**[Preference-Aware Pareto Steering for Multi-Task Speech LLMs](https://arxiv.org/abs/2610.27200)**<br>
Liuyuan Jiang, Vishal Sunder, Samuel Thomas, Brian Kingsbury, Jeff Kuo, Lisha Chen, George Saon. *arXiv preprint arXiv:2610.27200*, 2026.

EA-SURF adapts weighted-loss training to requested trade-offs among speech recognition, timestamp prediction, and speech translation. It measures performance relative to task-specific reference models and steers training toward the desired preference.

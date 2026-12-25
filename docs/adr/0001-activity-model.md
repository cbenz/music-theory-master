# Activity as a tagged union with series for levels

_Status: superseded by ADR 0008 (Sections, Topics and mixed Activities)._

Each **Topic** holds **Activities** tagged `tutorial`, `quiz`, or `explore`. A **Quiz** carries a **Skill** (what the learner knows how to do) and a **Level**; a **Tutorial** has ordered **Steps** with gating **Mini-quizzes**; an **Explore** has no **Level** and no scoring.

**Level** only makes sense inside a **Series**: the ordered activities sharing a **Topic** and tag — the tutorials of a topic, or the quizzes of a `(topic, skill)` pair. This allows one tutorial per level, and several quiz activities at the same level for different skills (identify level 1, construct level 1).

## Considered options

- **Facet-first**: `Activity = skill + mode`. Rejected because tutorials have no skill, explorers are tools rather than one skill, and the product `skill × mode` produces combinations that do not exist (`explore × dictate`).
- **Type-first without series**: levels would have to be globally unique per topic, which forbids parallel skills at the same level. Rejected.

## Consequences

- A **Topic quiz** is a quiz with a recap flag, covering all quiz activities of its topic.
- **Progress** is tracked per **Activity**; a **Topic** is done once all its tutorials and quizzes have been done at least once. **Explore** activities are optional and never block access.

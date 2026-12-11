from collections import defaultdict, deque
from functools import lru_cache

def canonical(state):
    aL,aR,bL,bR = state
    return tuple(sorted((aL,aR))) + tuple(sorted((bL,bR)))

def next_states(state):
    aL,aR,bL,bR = canonical(state)
    succ = set()

    for i,oh in enumerate((aL,aR)):
        if oh == 0: continue
        for j,bh in enumerate((bL,bR)):
            if bh == 0: continue
            new = [bL,bR,aL,aR]
            new[j] = bh + oh
            if new[j] >= 5:
                new[j] = 0
            succ.add(canonical(tuple(new)))

    total = aL + aR
    for x in range(5):
        y = total - x
        if 0 <= x < 5 and 0 <= y < 5:
            # (3,2) -> (2,3)
            new = canonical((bL,bR,x,y))
            if new[2:] != (aL,aR):
                succ.add(new)

    print(state, "->", succ)
    return succ

def build_graph(start=(1,1,1,1)):
    graph = defaultdict(set)
    q = deque([canonical(start)])
    seen = set([canonical(start)])

    while q:
        s = q.popleft()
        for nxt in next_states(s):
            graph[s].add(nxt)
            if nxt not in seen:
                seen.add(nxt)
                q.append(nxt)

    return graph, seen

def classify(graph, states):
    # values: "WIN", "LOSS", "DRAW", or None
    status = { s: None for s in states }

    # terminal losing states
    def is_loss(s):
        aL,aR,bL,bR = s
        return (aL == 0 and aR == 0)

    queue = deque()

    # Mark immediate loss states
    for s in states:
        if is_loss(s):
            status[s] = "LOSS"
            queue.append(s)

    # Precompute reverse edges
    parents = defaultdict(set)
    for s in states:
        for nxt in graph[s]:
            parents[nxt].add(s)

    # Track outdegree
    remaining = { s: len(graph[s]) for s in states }

    vis = set()

    # propagate WIN/LOSS
    while queue:
        s = queue.popleft()
        label = status[s]
        if s in vis:
            continue
        vis.add(s)

        for p in parents[s]:
            if status[p] is not None:
                continue
            if label == "LOSS":
                # p can move to a LOSS → p is WIN
                status[p] = "WIN"
                queue.append(p)
            else:
                # s is WIN → p loses one safe move
                remaining[p] -= 1
                if remaining[p] == 0:
                    # all children are WIN → p = LOSS
                    status[p] = "LOSS"
                    queue.append(p)

    # anything not labeled is DRAW
    for s in states:
        if status[s] is None:
            status[s] = "DRAW"

    return status

def export_graphviz(graph, status, filename="chopsticks.dot"):
    """
    graph   : dict[state -> set[state]]
    status  : dict[state -> "WIN"/"LOSS"/"DRAW"]
    """
    with open(filename, "w") as f:
        f.write("digraph Chopsticks {\n")

        # node styles
        colors = {"WIN": "green", "LOSS": "red", "DRAW": "gray"}

        for s, st in status.items():
            label = str(s)
            color = colors.get(st, "black")
            f.write(f"    \"{s}\" [label=\"{label}\" color={color}];\n")

        for s, outs in graph.items():
            for nxt in outs:
                f.write(f"    \"{s}\" -> \"{nxt}\";\n")

        f.write("}\n")

def export_cycles(graph, status, filename="cycles.dot"):
    with open(filename, "w") as f:
        f.write("digraph Cycles {\n")

        for s, outs in graph.items():
            if status[s] != "DRAW":
                continue
            for nxt in outs:
                if status[nxt] == "DRAW":
                    f.write(f"    \"{s}\" -> \"{nxt}\";\n")

        f.write("}\n")

def optimal_children(status, graph):
    best = {}

    for s, outs in graph.items():
        st = status[s]

        if st == "WIN":
            # force a win → must have at least one LOSS successor
            losers = [n for n in outs if status[n] == "LOSS"]
            if losers:
                best[s] = {losers[0]}    # choose a single forced-win line
            else:
                # Should not happen after classify, but fallback
                best[s] = set()

        elif st == "LOSS":
            # Everything is losing → show all
            best[s] = set(outs)

        elif st == "DRAW":
            # Keep only neutral successors
            draws = {n for n in outs if status[n] == "DRAW"}
            # If there are no DRAW successors, keep all (fall to loss/win anyway)
            best[s] = draws if draws else set(outs)

    return best

def reachable_subgraph(start, best):
    """
    BFS-reachability under filtered edges.
    Returns pruned_graph, visited_nodes
    """
    q = deque([start])
    seen = {start}
    pruned = defaultdict(set)

    while q:
        s = q.popleft()
        for nxt in best[s]:
            pruned[s].add(nxt)
            if nxt not in seen:
                seen.add(nxt)
                q.append(nxt)

    return pruned, seen


graph, states = build_graph()
status = classify(graph, states)

print("Initial position:", status[canonical((1,1,1,1))])
print("Counts:", {k: list(status.values()).count(k) for k in ["WIN","LOSS","DRAW"]})

export_graphviz(graph,status)
export_cycles(graph,status)
export_graphviz(graph,status)
best_graph = optimal_children(status, graph)
export_graphviz(best_graph, status, filename="chopsticks_optimal.dot")
pruned_graph, pruned_states = reachable_subgraph(canonical((1,1,1,1)), best_graph)
export_graphviz(pruned_graph, status, filename="chopsticks_pruned.dot")

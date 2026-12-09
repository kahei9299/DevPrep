## Approach

Build a directed graph from adjacent word comparisons: the first differing character gives an ordering edge. Run topological sort (Kahn's BFS). If a cycle exists, return "". If a shorter word appears after a longer word with the same prefix, the ordering is invalid.

## Complexity Analysis

- **Time Complexity:** O(C) where C = total characters across all words.
- **Space Complexity:** O(1) — at most 26 nodes in the graph.

## C++20 Implementation

```cpp
#include <vector>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <queue>
using namespace std;

class Solution {
public:
    string alienOrder(vector<string>& words) {
        unordered_map<char, unordered_set<char>> adj;
        unordered_map<char, int> indeg;
        for (auto& w : words)
            for (char c : w)
                indeg[c]; // ensure every char exists

        for (int i = 0; i + 1 < (int)words.size(); i++) {
            const string& a = words[i], &b = words[i+1];
            int len = min(a.size(), b.size());
            if (a.size() > b.size() && a.substr(0, len) == b.substr(0, len))
                return "";
            for (int j = 0; j < len; j++) {
                if (a[j] != b[j]) {
                    if (!adj[a[j]].contains(b[j])) {
                        adj[a[j]].insert(b[j]);
                        indeg[b[j]]++;
                    }
                    break;
                }
            }
        }

        queue<char> q;
        for (auto& [c, d] : indeg)
            if (d == 0) q.push(c);
        string result;
        while (!q.empty()) {
            char c = q.front(); q.pop();
            result += c;
            for (char nei : adj[c])
                if (--indeg[nei] == 0) q.push(nei);
        }
        return result.size() == indeg.size() ? result : "";
    }
};
```

## Important Edge Cases

- ["abc", "ab"] — invalid, return "".
- Single word — return all unique characters in any order.
- Multiple valid orderings — any topological sort is accepted.

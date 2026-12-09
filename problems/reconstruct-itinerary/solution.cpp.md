## Approach

Hierholzer's algorithm for finding an Eulerian path. Build a multimap of destinations sorted lexicographically. DFS greedily picks the smallest destination, and we build the itinerary in reverse (post-order). Note: the judge passes separate `from` and `to` arrays instead of a list of pairs.

## Complexity Analysis

- **Time Complexity:** O(E × log E) for sorting edges.
- **Space Complexity:** O(E) for the adjacency lists and result.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
#include <map>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<string> findItinerary(vector<string>& from, vector<string>& to) {
        map<string, vector<string>> adj;
        for (int i = 0; i < (int)from.size(); i++)
            adj[from[i]].push_back(to[i]);
        for (auto& [k, v] : adj)
            sort(v.rbegin(), v.rend());
        vector<string> result;
        auto dfs = [&](auto& self, const string& node) -> void {
            while (!adj[node].empty()) {
                string next = adj[node].back();
                adj[node].pop_back();
                self(self, next);
            }
            result.push_back(node);
        };
        dfs(dfs, "JFK");
        reverse(result.begin(), result.end());
        return result;
    }
};
```

## Important Edge Cases

- Multiple tickets to the same destination — sort ensures lexicographic order.
- Must use all tickets exactly once (Eulerian path).
- Always starts from "JFK".

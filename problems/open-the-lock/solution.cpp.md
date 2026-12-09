## Approach

BFS from "0000" to the target. Each state is a 4-digit string with 8 neighbors (each digit ±1 mod 10). Skip deadends using an unordered_set. Return the number of steps, or -1 if unreachable.

## Complexity Analysis

- **Time Complexity:** O(10⁴ × 8) = O(1) — bounded by the 10,000 possible states.
- **Space Complexity:** O(10⁴) for the visited set.

## C++20 Implementation

```cpp
#include <vector>
#include <string>
#include <unordered_set>
#include <queue>
using namespace std;

class Solution {
public:
    int openLock(vector<string>& deadends, string target) {
        unordered_set<string> dead(deadends.begin(), deadends.end());
        if (dead.contains("0000")) return -1;
        queue<string> q;
        q.push("0000");
        unordered_set<string> vis{"0000"};
        int steps = 0;
        while (!q.empty()) {
            int sz = q.size();
            while (sz--) {
                string cur = q.front(); q.pop();
                if (cur == target) return steps;
                for (int i = 0; i < 4; i++) {
                    for (int d : {1, -1}) {
                        string next = cur;
                        next[i] = '0' + (cur[i] - '0' + d + 10) % 10;
                        if (!vis.contains(next) && !dead.contains(next)) {
                            vis.insert(next);
                            q.push(next);
                        }
                    }
                }
            }
            steps++;
        }
        return -1;
    }
};
```

## Important Edge Cases

- "0000" is a deadend — return -1 immediately.
- Target is "0000" — return 0.
- All reachable states are deadends — return -1.

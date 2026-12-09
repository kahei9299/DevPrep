## Approach

Use two queues, one for Radiant indices and one for Dire indices. Each round, the senator with the smaller index bans the other and re-enters at index + n (to simulate circular order). Continue until one queue is empty.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(n).

## C++20 Implementation

```cpp
#include <string>
#include <queue>
using namespace std;

class Solution {
public:
    string predictPartyVictory(string senate) {
        int n = senate.size();
        queue<int> r, d;
        for (int i = 0; i < n; i++) {
            if (senate[i] == 'R') r.push(i);
            else d.push(i);
        }
        while (!r.empty() && !d.empty()) {
            int ri = r.front(), di = d.front();
            r.pop(); d.pop();
            if (ri < di) r.push(ri + n);
            else d.push(di + n);
        }
        return r.empty() ? "Dire" : "Radiant";
    }
};
```

## Important Edge Cases

- All same party: that party wins immediately.
- Alternating R and D.

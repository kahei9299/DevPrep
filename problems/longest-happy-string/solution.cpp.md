## Approach

Greedily pick the character with the highest remaining count, unless it would create three consecutive. In that case, pick the second-highest instead. Use a max-heap to always access the most frequent character.

## Complexity Analysis

- **Time Complexity:** O((a + b + c) log 3) = O(a + b + c).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <string>
#include <queue>
using namespace std;

class Solution {
public:
    string longestDiverseString(int a, int b, int c) {
        priority_queue<pair<int, char>> pq;
        if (a) pq.push({a, 'a'});
        if (b) pq.push({b, 'b'});
        if (c) pq.push({c, 'c'});
        string result;
        while (!pq.empty()) {
            auto [f1, c1] = pq.top(); pq.pop();
            int n = result.size();
            if (n >= 2 && result[n - 1] == c1 && result[n - 2] == c1) {
                if (pq.empty()) break;
                auto [f2, c2] = pq.top(); pq.pop();
                result += c2;
                if (f2 - 1 > 0) pq.push({f2 - 1, c2});
                pq.push({f1, c1});
            } else {
                result += c1;
                if (f1 - 1 > 0) pq.push({f1 - 1, c1});
            }
        }
        return result;
    }
};
```

## Important Edge Cases

- One count is much larger than others → limited by the "no three consecutive" rule.
- One or two counts are zero → only use available characters.
- All counts equal → alternating pattern, full length.

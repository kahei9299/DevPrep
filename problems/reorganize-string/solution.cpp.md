## Approach

Count character frequencies. Greedily place the most frequent character, then the next most frequent, alternating to avoid adjacency. Use a max-heap of (frequency, char). After placing one character, hold it aside for one round before re-inserting, ensuring no two adjacent are the same.

## Complexity Analysis

- **Time Complexity:** O(n log 26) = O(n), where n is the string length.
- **Space Complexity:** O(26) = O(1) for frequency counts and heap.

## C++20 Implementation

```cpp
#include <string>
#include <queue>
using namespace std;

class Solution {
public:
    string reorganizeString(string s) {
        int freq[26] = {};
        for (char c : s) freq[c - 'a']++;
        priority_queue<pair<int, char>> pq;
        for (int i = 0; i < 26; i++) {
            if (freq[i]) pq.push({freq[i], (char)('a' + i)});
        }
        string result;
        while (!pq.empty()) {
            auto [f1, c1] = pq.top(); pq.pop();
            if (!result.empty() && result.back() == c1) {
                if (pq.empty()) return "";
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

- One character dominates more than half → impossible, return "".
- All same character → only valid if length is 1.
- Two characters alternating → straightforward placement.

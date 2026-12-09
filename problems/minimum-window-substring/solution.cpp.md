## Approach

Sliding window with a need-count map. Expand right to include characters from t. When all characters are covered, shrink from left to find the minimum window. Track how many required characters are satisfied.

## Complexity Analysis

- **Time Complexity:** O(n + m) where n = len(s), m = len(t)
- **Space Complexity:** O(m) for the character maps

## C++20 Implementation

```cpp
#include <string>
#include <unordered_map>
using namespace std;

class Solution {
public:
    string minWindow(string s, string t) {
        unordered_map<char, int> need, window;
        for (char c : t) need[c]++;
        int have = 0, total = need.size();
        int bestLen = INT_MAX, bestStart = 0;
        int left = 0;
        for (int r = 0; r < (int)s.size(); r++) {
            window[s[r]]++;
            if (need.contains(s[r]) && window[s[r]] == need[s[r]]) {
                have++;
            }
            while (have == total) {
                int len = r - left + 1;
                if (len < bestLen) {
                    bestLen = len;
                    bestStart = left;
                }
                window[s[left]]--;
                if (need.contains(s[left]) && window[s[left]] < need[s[left]]) {
                    have--;
                }
                left++;
            }
        }
        return bestLen == INT_MAX ? "" : s.substr(bestStart, bestLen);
    }
};
```

## Important Edge Cases

- t longer than s: no valid window
- t has repeated characters: need multiple copies
- Multiple minimum windows: return the first one

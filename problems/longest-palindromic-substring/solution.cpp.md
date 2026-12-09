## Approach

Expand around center. For each index, try both odd-length and even-length palindromes by expanding outward while characters match. Track the longest found.

## Complexity Analysis

- **Time Complexity:** O(n²) — each expansion is O(n), done for each of 2n centers.
- **Space Complexity:** O(1) (excluding the output string).

## C++20 Implementation

```cpp
#include <string>
using namespace std;

class Solution {
public:
    string longestPalindrome(string s) {
        int n = s.size(), start = 0, maxLen = 1;
        auto expand = [&](int l, int r) {
            while (l >= 0 && r < n && s[l] == s[r]) { l--; r++; }
            if (r - l - 1 > maxLen) {
                maxLen = r - l - 1;
                start = l + 1;
            }
        };
        for (int i = 0; i < n; i++) {
            expand(i, i);     // odd
            expand(i, i + 1); // even
        }
        return s.substr(start, maxLen);
    }
};
```

## Important Edge Cases

- Single character: the character itself.
- All same characters: the entire string.
- No palindrome longer than 1: return any single character.

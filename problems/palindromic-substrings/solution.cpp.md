## Approach

Expand around center for each of the 2n-1 possible centers (odd and even length). Count each valid expansion as a palindromic substring.

## Complexity Analysis

- **Time Complexity:** O(n²).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <string>
using namespace std;

class Solution {
public:
    int countSubstrings(string s) {
        int n = s.size(), count = 0;
        for (int i = 0; i < n; i++) {
            for (int l = i, r = i; l >= 0 && r < n && s[l] == s[r]; l--, r++) count++;
            for (int l = i, r = i+1; l >= 0 && r < n && s[l] == s[r]; l--, r++) count++;
        }
        return count;
    }
};
```

## Important Edge Cases

- Single character: 1 palindrome.
- All same characters of length n: n*(n+1)/2 palindromes.

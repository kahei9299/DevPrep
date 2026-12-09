## Approach

Use a fixed-size sliding window of length `s1.size()` over `s2`. Compare character frequency arrays. If they match at any position, s2 contains a permutation of s1.

## Complexity Analysis

- **Time Complexity:** O(n) where n = len(s2)
- **Space Complexity:** O(1) — fixed 26-character arrays

## C++20 Implementation

```cpp
#include <string>
#include <array>
using namespace std;

class Solution {
public:
    bool checkInclusion(string s1, string s2) {
        if (s1.size() > s2.size()) return false;
        array<int, 26> freq{}, window{};
        for (char c : s1) freq[c - 'a']++;
        for (int i = 0; i < (int)s2.size(); i++) {
            window[s2[i] - 'a']++;
            if (i >= (int)s1.size()) {
                window[s2[i - s1.size()] - 'a']--;
            }
            if (window == freq) return true;
        }
        return false;
    }
};
```

## Important Edge Cases

- s1 longer than s2: immediately false
- s1 equals s2: returns true
- s1 is a single character: check if it exists in s2

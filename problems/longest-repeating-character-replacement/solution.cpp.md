## Approach

Sliding window tracking character frequencies. The window is valid when `windowSize - maxFreq <= k` (we can replace the non-dominant characters). When invalid, shrink from the left.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1) — fixed 26-character frequency array

## C++20 Implementation

```cpp
#include <string>
#include <array>
using namespace std;

class Solution {
public:
    int characterReplacement(string s, int k) {
        array<int, 26> freq{};
        int best = 0, maxFreq = 0, left = 0;
        for (int r = 0; r < (int)s.size(); r++) {
            freq[s[r] - 'A']++;
            maxFreq = max(maxFreq, freq[s[r] - 'A']);
            if (r - left + 1 - maxFreq > k) {
                freq[s[left] - 'A']--;
                left++;
            }
            best = max(best, r - left + 1);
        }
        return best;
    }
};
```

## Important Edge Cases

- k = 0: longest run of same character
- k >= n: entire string
- Single character: length 1

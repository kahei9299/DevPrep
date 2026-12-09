## Approach

Sliding window with a hash map tracking the last index of each character. When a duplicate is found, move the left boundary past the previous occurrence.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(min(n, alphabet_size))

## C++20 Implementation

```cpp
#include <string>
#include <unordered_map>
using namespace std;

class Solution {
public:
    int lengthOfLongestSubstring(string s) {
        unordered_map<char, int> last;
        int best = 0, left = 0;
        for (int i = 0; i < (int)s.size(); i++) {
            if (last.contains(s[i]) && last[s[i]] >= left) {
                left = last[s[i]] + 1;
            }
            last[s[i]] = i;
            best = max(best, i - left + 1);
        }
        return best;
    }
};
```

## Important Edge Cases

- All unique characters: entire string
- All same characters: length 1
- Empty string: returns 0

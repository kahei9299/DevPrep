## Approach

Use two pointers. When a mismatch is found, check if skipping the left or skipping the right character yields a palindrome for the remaining substring.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <string>
using namespace std;

class Solution {
public:
    bool validPalindrome(string s) {
        int l = 0, r = (int)s.size() - 1;
        while (l < r) {
            if (s[l] != s[r]) {
                return isPalin(s, l + 1, r) || isPalin(s, l, r - 1);
            }
            l++; r--;
        }
        return true;
    }

private:
    bool isPalin(const string& s, int l, int r) {
        while (l < r) {
            if (s[l++] != s[r--]) return false;
        }
        return true;
    }
};
```

## Important Edge Cases

- Already a palindrome: no deletion needed
- Deletion at the very beginning or end
- Both skip-left and skip-right need checking

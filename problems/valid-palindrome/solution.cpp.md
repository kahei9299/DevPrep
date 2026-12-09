## Approach

Use two pointers from both ends. Skip non-alphanumeric characters and compare case-insensitively.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <string>
using namespace std;

class Solution {
public:
    bool isPalindrome(string s) {
        int l = 0, r = (int)s.size() - 1;
        while (l < r) {
            while (l < r && !isalnum(s[l])) l++;
            while (l < r && !isalnum(s[r])) r--;
            if (tolower(s[l]) != tolower(s[r])) return false;
            l++; r--;
        }
        return true;
    }
};
```

## Important Edge Cases

- Empty string: is a palindrome
- Only non-alphanumeric characters: is a palindrome
- Mixed case: compared case-insensitively

## Approach

Reverse the string in-place using two pointers from both ends moving toward the center.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <string>
#include <algorithm>
using namespace std;

class Solution {
public:
    string reverseString(string s) {
        ranges::reverse(s);
        return s;
    }
};
```

## Important Edge Cases

- Empty string: returns empty
- Single character: returns unchanged
- Palindrome: same after reversal

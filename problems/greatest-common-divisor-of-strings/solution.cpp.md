## Approach

If `str1 + str2 != str2 + str1`, no common divisor string exists. Otherwise the GCD string has length `gcd(len(str1), len(str2))` and is the prefix of that length.

## Complexity Analysis

- **Time Complexity:** O(n + m) for string concatenation and comparison.
- **Space Complexity:** O(n + m).

## C++20 Implementation

```cpp
#include <string>
#include <numeric>
using namespace std;

class Solution {
public:
    string gcdOfStrings(string str1, string str2) {
        if (str1 + str2 != str2 + str1) return "";
        return str1.substr(0, gcd(str1.size(), str2.size()));
    }
};
```

## Important Edge Cases

- One string is a multiple of the other.
- No common divisor: return "".

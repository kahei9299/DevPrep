## Approach

Traverse both strings from right to left, adding digits and carrying. Build the result in reverse, then reverse at the end.

## Complexity Analysis

- **Time Complexity:** O(max(m, n)).
- **Space Complexity:** O(max(m, n)).

## C++20 Implementation

```cpp
#include <string>
#include <algorithm>
using namespace std;

class Solution {
public:
    string addBinary(string a, string b) {
        string res;
        int i = a.size() - 1, j = b.size() - 1, carry = 0;
        while (i >= 0 || j >= 0 || carry) {
            int sum = carry;
            if (i >= 0) sum += a[i--] - '0';
            if (j >= 0) sum += b[j--] - '0';
            res += (char)('0' + sum % 2);
            carry = sum / 2;
        }
        ranges::reverse(res);
        return res;
    }
};
```

## Important Edge Cases

- One string is "0".
- Different lengths.

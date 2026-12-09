## Approach

Simulate grade-school multiplication. For each pair of digits `num1[i]` and `num2[j]`, add their product to position `[i+j+1]` in a result array, carrying over to `[i+j]`. Convert the result array to a string, skipping leading zeros.

## Complexity Analysis

- **Time Complexity:** O(m·n).
- **Space Complexity:** O(m+n).

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    string multiply(string num1, string num2) {
        int m = num1.size(), n = num2.size();
        vector<int> res(m + n, 0);
        for (int i = m - 1; i >= 0; i--) {
            for (int j = n - 1; j >= 0; j--) {
                int mul = (num1[i] - '0') * (num2[j] - '0');
                int p1 = i + j, p2 = i + j + 1;
                int sum = mul + res[p2];
                res[p2] = sum % 10;
                res[p1] += sum / 10;
            }
        }
        string s;
        for (int d : res)
            if (!(s.empty() && d == 0))
                s += (char)('0' + d);
        return s.empty() ? "0" : s;
    }
};
```

## Important Edge Cases

- Either number is "0": return "0".
- Very large numbers (100+ digits).

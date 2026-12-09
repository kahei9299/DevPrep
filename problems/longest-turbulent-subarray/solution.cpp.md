## Approach

Track two counters: `inc` for subarrays ending with an increase, `dec` for ending with a decrease. At each step, if `arr[i] > arr[i-1]`, then `inc = dec + 1` and `dec = 1`; if `arr[i] < arr[i-1]`, then `dec = inc + 1` and `inc = 1`; otherwise reset both to 1.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int maxTurbulenceSize(vector<int>& arr) {
        int n = arr.size(), inc = 1, dec = 1, ans = 1;
        for (int i = 1; i < n; i++) {
            if (arr[i] > arr[i - 1]) {
                inc = dec + 1;
                dec = 1;
            } else if (arr[i] < arr[i - 1]) {
                dec = inc + 1;
                inc = 1;
            } else {
                inc = dec = 1;
            }
            ans = max(ans, max(inc, dec));
        }
        return ans;
    }
};
```

## Important Edge Cases

- All equal elements: answer is 1.
- Two elements: answer is 2 if different, 1 if equal.

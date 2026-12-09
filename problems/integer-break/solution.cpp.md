## Approach

Math/greedy: maximize the product by using as many 3s as possible, since 3 gives the highest product per unit. If remainder is 1, use one fewer 3 and one more 2×2. Special cases for n ≤ 3.

## Complexity Analysis

- **Time Complexity:** O(1) (or O(log n) if using pow).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int integerBreak(int n) {
        if (n == 2) return 1;
        if (n == 3) return 2;
        int result = 1;
        while (n > 4) { result *= 3; n -= 3; }
        return result * n;
    }
};
```

## Important Edge Cases

- n=2: must split into 1+1, product is 1.
- n=3: 1+2 gives 2.
- n=4: 2+2 gives 4 (not 3+1=3).

## Approach

Greedy: track counts of $5 and $10 bills. For $10, give back a $5. For $20, prefer giving $10+$5 (preserves $5 bills), fallback to three $5s. Return false if change cannot be made.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    bool lemonadeChange(vector<int>& bills) {
        int five = 0, ten = 0;
        for (int b : bills) {
            if (b == 5) {
                five++;
            } else if (b == 10) {
                if (five == 0) return false;
                five--;
                ten++;
            } else {
                if (ten > 0 && five > 0) {
                    ten--;
                    five--;
                } else if (five >= 3) {
                    five -= 3;
                } else {
                    return false;
                }
            }
        }
        return true;
    }
};
```

## Important Edge Cases

- All $5 bills: always true.
- First customer pays $10 or $20: always false.

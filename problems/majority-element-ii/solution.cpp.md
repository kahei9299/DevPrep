## Approach

Extended Boyer-Moore voting with two candidates. At most two elements can appear more than ⌊n/3⌋ times. Track two candidates and their counts, then verify their actual frequencies.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> majorityElement(vector<int>& nums) {
        int c1 = 0, c2 = 0, cnt1 = 0, cnt2 = 0;
        for (int x : nums) {
            if (cnt1 > 0 && x == c1) cnt1++;
            else if (cnt2 > 0 && x == c2) cnt2++;
            else if (cnt1 == 0) { c1 = x; cnt1 = 1; }
            else if (cnt2 == 0) { c2 = x; cnt2 = 1; }
            else { cnt1--; cnt2--; }
        }
        cnt1 = cnt2 = 0;
        for (int x : nums) {
            if (x == c1) cnt1++;
            else if (x == c2) cnt2++;
        }
        int threshold = (int)nums.size() / 3;
        vector<int> result;
        if (cnt1 > threshold) result.push_back(c1);
        if (cnt2 > threshold) result.push_back(c2);
        return result;
    }
};
```

## Important Edge Cases

- All elements the same: single result
- No element exceeds n/3: empty result
- Exactly two elements exceeding threshold

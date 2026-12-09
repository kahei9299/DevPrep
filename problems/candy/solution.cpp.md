## Approach

Two-pass greedy. First pass left to right: if rating increases, increment candy count. Second pass right to left: if rating increases going right to left, ensure candy count is at least one more than the right neighbor. Sum all candies.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(n).

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int candy(vector<int>& ratings) {
        int n = ratings.size();
        vector<int> candies(n, 1);
        for (int i = 1; i < n; i++)
            if (ratings[i] > ratings[i - 1])
                candies[i] = candies[i - 1] + 1;
        for (int i = n - 2; i >= 0; i--)
            if (ratings[i] > ratings[i + 1])
                candies[i] = max(candies[i], candies[i + 1] + 1);
        int sum = 0;
        for (int c : candies) sum += c;
        return sum;
    }
};
```

## Important Edge Cases

- All equal ratings: everyone gets 1 candy.
- Strictly decreasing: candies are n, n-1, ..., 1.

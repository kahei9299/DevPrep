## Approach

Track in-degree and out-degree for each person. The town judge has in-degree n-1 and out-degree 0. Use a single array: increment for being trusted, decrement for trusting someone. The person with score n-1 is the judge.

## Complexity Analysis

- **Time Complexity:** O(n + e), where e is the number of trust relationships.
- **Space Complexity:** O(n).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int findJudge(int n, vector<vector<int>>& trust) {
        vector<int> score(n + 1, 0);
        for (auto& t : trust) {
            score[t[0]]--;
            score[t[1]]++;
        }
        for (int i = 1; i <= n; i++)
            if (score[i] == n - 1) return i;
        return -1;
    }
};
```

## Important Edge Cases

- n = 1 and no trust edges → person 1 is the judge.
- No judge exists → return -1.
- Everyone trusts everyone → no one has out-degree 0.

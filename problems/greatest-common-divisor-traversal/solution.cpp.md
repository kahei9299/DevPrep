## Approach

Two elements can be connected if they share a common prime factor. Factor each number and union all indices that share a prime factor using Union-Find. Check if all indices belong to one component. To avoid O(n²) pairwise checks, map each prime to the first index that has it.

## Complexity Analysis

- **Time Complexity:** O(n × √max(nums)) for factorization.
- **Space Complexity:** O(n + max(nums)) for the prime-to-index map and UF.

## C++20 Implementation

```cpp
#include <vector>
#include <unordered_map>
using namespace std;

class Solution {
public:
    bool canTraverseAllPairs(vector<int>& nums) {
        int n = nums.size();
        if (n == 1) return true;
        vector<int> par(n), rnk(n, 0);
        for (int i = 0; i < n; i++) par[i] = i;
        auto find = [&](auto& self, int x) -> int {
            if (par[x] != x) par[x] = self(self, par[x]);
            return par[x];
        };
        auto unite = [&](int a, int b) {
            a = find(find, a); b = find(find, b);
            if (a == b) return;
            if (rnk[a] < rnk[b]) swap(a, b);
            par[b] = a;
            if (rnk[a] == rnk[b]) rnk[a]++;
        };

        unordered_map<int, int> primeFirst;
        for (int i = 0; i < n; i++) {
            if (nums[i] == 1) return false; // gcd(1,x)=1 for x>1, can't connect
            int x = nums[i];
            for (int p = 2; (long long)p * p <= x; p++) {
                if (x % p == 0) {
                    if (primeFirst.contains(p)) unite(i, primeFirst[p]);
                    else primeFirst[p] = i;
                    while (x % p == 0) x /= p;
                }
            }
            if (x > 1) {
                if (primeFirst.contains(x)) unite(i, primeFirst[x]);
                else primeFirst[x] = i;
            }
        }

        int root = find(find, 0);
        for (int i = 1; i < n; i++)
            if (find(find, i) != root) return false;
        return true;
    }
};
```

## Important Edge Cases

- Array contains 1 — cannot traverse (gcd(1, x) = 1 for all x > 1).
- Single element — trivially true.
- All same value — connected if value > 1.
- Large values — factorize up to √(10⁵).

## Approach

Union-Find on emails. Map each email to an index and union all emails belonging to the same account. After processing, group emails by root, sort each group, and prepend the account name.

## Complexity Analysis

- **Time Complexity:** O(n × k × α(n) + n × k × log(k)) where n = accounts, k = avg emails per account. Sorting dominates.
- **Space Complexity:** O(n × k) for the email-to-index mapping.

## C++20 Implementation

```cpp
#include <vector>
#include <string>
#include <unordered_map>
#include <map>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<vector<string>> accountsMerge(vector<vector<string>>& accounts) {
        unordered_map<string, int> emailId;
        unordered_map<string, string> emailName;
        vector<int> parent, rank_;
        int id = 0;

        auto find = [&](auto& self, int x) -> int {
            if (parent[x] != x) parent[x] = self(self, parent[x]);
            return parent[x];
        };
        auto unite = [&](int a, int b) {
            a = find(find, a); b = find(find, b);
            if (a == b) return;
            if (rank_[a] < rank_[b]) swap(a, b);
            parent[b] = a;
            if (rank_[a] == rank_[b]) rank_[a]++;
        };

        for (auto& acc : accounts) {
            for (int i = 1; i < (int)acc.size(); i++) {
                if (!emailId.contains(acc[i])) {
                    emailId[acc[i]] = id++;
                    parent.push_back((int)parent.size());
                    rank_.push_back(0);
                }
                emailName[acc[i]] = acc[0];
                if (i > 1) unite(emailId[acc[1]], emailId[acc[i]]);
            }
        }

        map<int, vector<string>> groups;
        for (auto& [email, idx] : emailId)
            groups[find(find, idx)].push_back(email);

        vector<vector<string>> res;
        for (auto& [root, emails] : groups) {
            sort(emails.begin(), emails.end());
            emails.insert(emails.begin(), emailName[emails[0]]);
            res.push_back(move(emails));
        }
        return res;
    }
};
```

## Important Edge Cases

- Same email in different accounts — accounts must be merged.
- Account with single email — still appears in output.
- Multiple disjoint groups sharing the same person name — remain separate.

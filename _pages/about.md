---
layout: default
permalink: /
redirect_from:
  - /about/
  - /about.html
---

{% for item in site.data.navigation.main %}
{% include section-card.html item=item %}
{% endfor %}
